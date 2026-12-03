import { Injectable } from '@nestjs/common';
import type { NotificationsQuery } from '@repo/contracts';
import { PrismaNotificationsRepository } from '@/modules/notifications/repositories/prisma-notifications.repository.js';

@Injectable()
export class NotificationsService {
  constructor(private readonly notifications: PrismaNotificationsRepository) {}

  list(userId: string, query: NotificationsQuery) {
    return this.notifications.list(userId, query);
  }

  markRead(userId: string, notificationId: string) {
    return this.notifications.markRead(userId, notificationId);
  }

  markAllRead(userId: string) {
    return this.notifications.markAllRead(userId);
  }
}
