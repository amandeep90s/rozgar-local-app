import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { NotificationDeliveryAlertService } from '@/modules/notifications/notification-delivery-alert.service.js';
import { NotificationOutboxProcessor } from '@/modules/notifications/notification-outbox.processor.js';

const pollIntervalMilliseconds = 5_000;
const pollFailureAlertCooldownMilliseconds = 15 * 60_000;

@Injectable()
export class NotificationOutboxWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationOutboxWorker.name);
  private timer?: ReturnType<typeof setInterval>;
  private lastPollFailureAlertAt: number | null = null;

  constructor(
    private readonly processor: NotificationOutboxProcessor,
    private readonly deliveryAlerts: NotificationDeliveryAlertService,
  ) {}

  onModuleInit() {
    void this.poll();
    this.timer = setInterval(() => void this.poll(), pollIntervalMilliseconds);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async poll() {
    try {
      await this.processor.processPending();
      this.lastPollFailureAlertAt = null;
    } catch (error) {
      const errorCode = error instanceof Error ? error.name : 'UnknownError';
      this.logger.error(`Notification outbox polling failed (${errorCode})`);
      const now = Date.now();
      if (
        this.lastPollFailureAlertAt === null ||
        now - this.lastPollFailureAlertAt >= pollFailureAlertCooldownMilliseconds
      ) {
        this.lastPollFailureAlertAt = now;
        await this.deliveryAlerts.notify({ channel: 'worker', errorCode });
      }
    }
  }
}
