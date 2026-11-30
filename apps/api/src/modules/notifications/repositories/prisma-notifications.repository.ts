import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  NotificationReadResponse,
  NotificationsListResponse,
  NotificationsQuery,
  NotificationsReadAllResponse,
} from '@repo/contracts';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { localizeNotificationContent } from '@/modules/notifications/notification-content.js';
import { NotificationsRepository } from '@/modules/notifications/repositories/notifications.repository.js';

@Injectable()
export class PrismaNotificationsRepository implements NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: NotificationsQuery): Promise<NotificationsListResponse> {
    const where = { userId };
    const skip = (query.page - 1) * query.pageSize;
    const [items, total, unreadCount, user] = await Promise.all([
      this.prisma.client.notification.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take: query.pageSize,
        select: {
          id: true,
          type: true,
          title: true,
          body: true,
          resourceType: true,
          resourceId: true,
          data: true,
          readAt: true,
          createdAt: true,
        },
      }),
      this.prisma.client.notification.count({ where }),
      this.prisma.client.notification.count({ where: { userId, readAt: null } }),
      this.prisma.client.user.findUnique({
        where: { id: userId },
        select: { preferredLanguage: true },
      }),
    ]);

    return {
      items: items.map((item) => {
        const content = localizeNotificationContent(item, user?.preferredLanguage ?? 'en');
        return {
          id: item.id,
          type: item.type,
          title: content.title,
          body: content.body,
          resourceType: item.resourceType,
          resourceId: item.resourceId,
          readAt: item.readAt?.toISOString() ?? null,
          createdAt: item.createdAt.toISOString(),
        };
      }),
      unreadCount,
      pageInfo: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        hasNextPage: skip + items.length < total,
      },
    };
  }

  async markRead(userId: string, notificationId: string): Promise<NotificationReadResponse> {
    const existing = await this.prisma.client.notification.findFirst({
      where: { id: notificationId, userId },
      select: { id: true, readAt: true },
    });
    if (!existing) throw new NotFoundException('Notification not found');
    if (existing.readAt) {
      return { id: existing.id, readAt: existing.readAt.toISOString() };
    }

    const now = new Date();
    const updated = await this.prisma.client.notification.updateMany({
      where: { id: notificationId, userId, readAt: null },
      data: { readAt: now },
    });
    if (updated.count === 1) return { id: notificationId, readAt: now.toISOString() };

    const latest = await this.prisma.client.notification.findFirst({
      where: { id: notificationId, userId },
      select: { id: true, readAt: true },
    });
    if (!latest) throw new NotFoundException('Notification not found');
    if (!latest.readAt) throw new Error('Notification read state could not be updated');
    return { id: latest.id, readAt: latest.readAt.toISOString() };
  }

  async markAllRead(userId: string): Promise<NotificationsReadAllResponse> {
    const readAt = new Date();
    const result = await this.prisma.client.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt },
    });
    return { updatedCount: result.count, readAt: readAt.toISOString() };
  }
}
