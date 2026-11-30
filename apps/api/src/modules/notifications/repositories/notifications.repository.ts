import type {
  NotificationReadResponse,
  NotificationsListResponse,
  NotificationsQuery,
  NotificationsReadAllResponse,
} from '@repo/contracts';

export abstract class NotificationsRepository {
  abstract list(userId: string, query: NotificationsQuery): Promise<NotificationsListResponse>;
  abstract markRead(userId: string, notificationId: string): Promise<NotificationReadResponse>;
  abstract markAllRead(userId: string): Promise<NotificationsReadAllResponse>;
}
