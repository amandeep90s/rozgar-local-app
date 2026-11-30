import { Module } from '@nestjs/common';
import { DatabaseModule } from '@/infrastructure/database/database.module.js';
import { MailModule } from '@/infrastructure/mail/mail.module.js';
import { AuthModule } from '@/modules/auth/auth.module.js';
import { NotificationAuthGuard } from '@/modules/notifications/notification-auth.guard.js';
import { NotificationDeliveryAlertService } from '@/modules/notifications/notification-delivery-alert.service.js';
import { NotificationOutboxProcessor } from '@/modules/notifications/notification-outbox.processor.js';
import { NotificationOutboxWorker } from '@/modules/notifications/notification-outbox.worker.js';
import { NotificationsController } from '@/modules/notifications/notifications.controller.js';
import { NotificationsRepository } from '@/modules/notifications/repositories/notifications.repository.js';
import { PrismaNotificationsRepository } from '@/modules/notifications/repositories/prisma-notifications.repository.js';
import { NotificationsService } from '@/modules/notifications/services/notifications.service.js';

@Module({
  imports: [DatabaseModule, AuthModule, MailModule],
  controllers: [NotificationsController],
  providers: [
    NotificationAuthGuard,
    NotificationDeliveryAlertService,
    NotificationOutboxProcessor,
    NotificationOutboxWorker,
    NotificationsService,
    { provide: NotificationsRepository, useClass: PrismaNotificationsRepository },
  ],
})
export class NotificationsModule {}
