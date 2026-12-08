import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private events: EventEmitter2,
  ) {}

  async login(email: string, password: string, ip?: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.active) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await argon2.verify(user.password, password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = this.generateAccessToken(user.id, user.email, user.role);
    const refreshToken = await this.createRefreshToken(user.id);

    this.events.emit('audit.log', {
      module: 'AUTH',
      action: 'AUTH_LOGIN',
      actorId: user.id,
      ipAddress: ip,
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        surname: user.surname,
        role: user.role,
        modules: user.modules,
      },
    };
  }

  async refresh(currentRefreshToken: string) {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: currentRefreshToken },
      include: { user: true },
    });

    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Rotate: revoke old, issue new
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked: true },
    });

    const accessToken = this.generateAccessToken(stored.user.id, stored.user.email, stored.user.role);
    const refreshToken = await this.createRefreshToken(stored.user.id);

    return { accessToken, refreshToken };
  }

  async logout(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });

    this.events.emit('audit.log', {
      module: 'AUTH',
      action: 'AUTH_LOGOUT',
      actorId: userId,
    });
  }

  async forgotPassword(email: string, ip?: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Always return success to prevent email enumeration
    if (!user) return;

    const otp = this.generateOtp();
    const otpHash = await argon2.hash(otp, { type: argon2.argon2id });

    // Invalidate previous OTPs
    await this.prisma.otpToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    await this.prisma.otpToken.create({
      data: {
        userId: user.id,
        otpHash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      },
    });

    // TODO: Enqueue email job via BullMQ
    console.log(`[DEV] OTP for ${email}: ${otp}`);

    this.events.emit('audit.log', {
      module: 'AUTH',
      action: 'AUTH_OTP_REQUESTED',
      actorId: user.id,
      ipAddress: ip,
      metadata: { email },
    });
  }

  async verifyOtp(email: string, otp: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new BadRequestException('Invalid OTP');

    const otpRecord = await this.prisma.otpToken.findFirst({
      where: { userId: user.id, used: false },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) throw new BadRequestException('No active OTP found');
    if (otpRecord.expiresAt < new Date()) throw new BadRequestException('OTP has expired');
    if (otpRecord.attempts >= 5) throw new BadRequestException('Too many attempts. Request a new OTP.');

    const valid = await argon2.verify(otpRecord.otpHash, otp);
    if (!valid) {
      await this.prisma.otpToken.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid OTP');
    }

    // Mark OTP as used
    await this.prisma.otpToken.update({
      where: { id: otpRecord.id },
      data: { used: true },
    });

    // Generate a single-use reset session token
    const resetSessionToken = crypto.randomBytes(32).toString('hex');

    // Store it temporarily (reuse OTP table with a convention)
    const resetHash = await argon2.hash(resetSessionToken, { type: argon2.argon2id });
    await this.prisma.otpToken.create({
      data: {
        userId: user.id,
        otpHash: resetHash,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
      },
    });

    return { resetSessionToken };
  }

  async resetPassword(resetSessionToken: string, newPassword: string, ip?: string) {
    // Find an unused OTP record that could be a reset token
    const allPending = await this.prisma.otpToken.findMany({
      where: { used: false, expiresAt: { gt: new Date() } },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });

    let matched: (typeof allPending)[0] | null = null;
    for (const record of allPending) {
      const valid = await argon2.verify(record.otpHash, resetSessionToken);
      if (valid) {
        matched = record;
        break;
      }
    }

    if (!matched) throw new BadRequestException('Invalid or expired reset token');

    const passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: matched.userId },
        data: { password: passwordHash },
      }),
      this.prisma.otpToken.update({
        where: { id: matched.id },
        data: { used: true },
      }),
      // Revoke all refresh tokens
      this.prisma.refreshToken.updateMany({
        where: { userId: matched.userId, revoked: false },
        data: { revoked: true },
      }),
    ]);

    this.events.emit('audit.log', {
      module: 'AUTH',
      action: 'AUTH_PASSWORD_RESET',
      actorId: matched.userId,
      ipAddress: ip,
    });
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, surname: true, role: true, modules: true },
    });
    if (!user) throw new UnauthorizedException();
    return user;
  }

  private generateAccessToken(userId: string, email: string, role: string): string {
    return this.jwt.sign(
      { sub: userId, email, role },
      { expiresIn: this.config.get('JWT_ACCESS_EXPIRY', '15m') },
    );
  }

  private async createRefreshToken(userId: string): Promise<string> {
    const token = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.refreshToken.create({
      data: { token, userId, expiresAt },
    });

    return token;
  }

  private generateOtp(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }
}
