import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '../../database/prisma.service';

interface AuditEvent {
  module: string;
  action: string;
  actorId?: string;
  resourceId?: string;
  ipAddress?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class AuditListener {
  constructor(private prisma: PrismaService) {}

  @OnEvent('audit.log', { async: true })
  async handleAuditEvent(event: AuditEvent) {
    await this.prisma.auditLog.create({
      data: {
        module: event.module,
        action: event.action,
        actorId: event.actorId,
        resourceId: event.resourceId,
        ipAddress: event.ipAddress,
        metadata: event.metadata ?? undefined,
      },
    });
  }
}
