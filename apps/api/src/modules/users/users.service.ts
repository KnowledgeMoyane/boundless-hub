import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma.service';
import { Role, Module } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private events: EventEmitter2,
  ) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: { id: true, email: true, name: true, surname: true, role: true, modules: true, active: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, surname: true, role: true, modules: true, active: true, createdAt: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(
    data: { name: string; surname: string; email: string; password: string; role: Role; modules: Module[] },
    actorId: string,
    ip?: string,
  ) {
    const existing = await this.prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new ConflictException('Email already in use');

    const password = await argon2.hash(data.password, { type: argon2.argon2id });
    const user = await this.prisma.user.create({
      data: { ...data, password },
      select: { id: true, email: true, name: true, surname: true, role: true, modules: true, active: true, createdAt: true },
    });

    this.events.emit('audit.log', {
      module: 'USERS',
      action: 'USER_CREATED',
      actorId,
      resourceId: user.id,
      ipAddress: ip,
      metadata: { email: user.email, role: user.role },
    });

    return user;
  }

  async update(
    id: string,
    data: Partial<{ name: string; surname: string; email: string; role: Role; modules: Module[]; active: boolean }>,
    actorId: string,
    ip?: string,
  ) {
    await this.findById(id);
    const user = await this.prisma.user.update({
      where: { id },
      data,
      select: { id: true, email: true, name: true, surname: true, role: true, modules: true, active: true, createdAt: true },
    });

    this.events.emit('audit.log', {
      module: 'USERS',
      action: 'USER_UPDATED',
      actorId,
      resourceId: user.id,
      ipAddress: ip,
      metadata: data,
    });

    return user;
  }

  async delete(id: string, actorId: string, ip?: string) {
    await this.findById(id);
    await this.prisma.user.update({
      where: { id },
      data: { active: false },
    });

    this.events.emit('audit.log', {
      module: 'USERS',
      action: 'USER_DELETED',
      actorId,
      resourceId: id,
      ipAddress: ip,
    });

    return { message: 'User deactivated' };
  }
}
