import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../database/prisma.service';
import { NotificationPriority } from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private events: EventEmitter2,
  ) {}

  async create(
    data: { title: string; body: string; priority?: NotificationPriority },
    createdById: string,
    ip?: string,
  ) {
    const notification = await this.prisma.notification.create({
      data: {
        title: data.title.trim(),
        body: data.body.trim(),
        priority: data.priority || NotificationPriority.GENERAL,
        createdById,
      },
      include: { createdBy: { select: { name: true, surname: true } } },
    });

    this.events.emit('audit.log', {
      module: 'USERS',
      action: 'USER_CREATED',
      actorId: createdById,
      resourceId: notification.id,
      ipAddress: ip,
      metadata: { type: 'notification', title: data.title },
    });

    return notification;
  }

  async findAll(limit = 20) {
    return this.prisma.notification.findMany({
      include: { createdBy: { select: { name: true, surname: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async delete(id: string) {
    await this.prisma.notification.delete({ where: { id } });
    return { message: 'Notification deleted' };
  }
}
