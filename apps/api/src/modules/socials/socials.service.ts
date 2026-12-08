import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../database/prisma.service';
import { PostStatus, TargetStatus, SocialPlatform } from '@prisma/client';

@Injectable()
export class SocialsService {
  constructor(
    private prisma: PrismaService,
    private events: EventEmitter2,
  ) {}

  async createPost(
    data: { caption: string; mediaUrls: string[]; platforms: SocialPlatform[]; scheduledAt?: string },
    createdById: string,
    ip?: string,
  ) {
    // For each selected platform, find the connected account
    const accounts = await this.prisma.socialAccount.findMany({
      where: { platform: { in: data.platforms } },
    });

    const post = await this.prisma.socialPost.create({
      data: {
        caption: data.caption,
        mediaUrls: data.mediaUrls,
        status: PostStatus.QUEUED,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
        createdById,
        targets: {
          create: accounts.map((acc) => ({
            accountId: acc.id,
            platform: acc.platform,
            status: TargetStatus.PENDING,
          })),
        },
      },
      include: { targets: true },
    });

    // TODO: Push jobs to BullMQ social-publish queue

    this.events.emit('audit.log', {
      module: 'SOCIALS',
      action: 'SOCIAL_POST_CREATED',
      actorId: createdById,
      resourceId: post.id,
      ipAddress: ip,
      metadata: { platforms: data.platforms, targetCount: accounts.length },
    });

    return post;
  }

  async listPosts(createdById?: string) {
    return this.prisma.socialPost.findMany({
      where: createdById ? { createdById } : {},
      include: { targets: true, createdBy: { select: { name: true, surname: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPost(id: string) {
    const post = await this.prisma.socialPost.findUnique({
      where: { id },
      include: { targets: { include: { account: true } }, createdBy: { select: { name: true, surname: true } } },
    });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async deletePost(id: string, actorId: string, ip?: string) {
    await this.getPost(id);
    await this.prisma.socialPost.delete({ where: { id } });

    this.events.emit('audit.log', {
      module: 'SOCIALS',
      action: 'SOCIAL_POST_DELETED',
      actorId,
      resourceId: id,
      ipAddress: ip,
    });

    return { message: 'Post deleted' };
  }

  async listAccounts() {
    return this.prisma.socialAccount.findMany({
      select: { id: true, platform: true, accountName: true, tokenExpiresAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPresignedUrl(_fileName: string, _contentType: string) {
    // TODO: Implement S3 presigned URL generation
    return { uploadUrl: 'https://placeholder.local/upload', fileKey: 'placeholder' };
  }
}
