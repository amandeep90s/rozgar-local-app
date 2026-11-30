import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type NotificationDeliveryAlert = {
  channel: 'in_app' | 'email' | 'worker';
  outboxId?: string;
  attempts?: number;
  errorCode: string;
};

@Injectable()
export class NotificationDeliveryAlertService implements OnModuleInit {
  private readonly logger = new Logger(NotificationDeliveryAlertService.name);

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    if (!this.config.get<string>('NOTIFICATION_ALERT_WEBHOOK_URL')) {
      this.logger.warn(
        'Notification alert webhook is not configured; terminal failures will only be logged',
      );
    }
  }

  async notify(alert: NotificationDeliveryAlert): Promise<void> {
    const payload = {
      event: 'notification_delivery_failed',
      severity: 'critical',
      service: 'api',
      occurredAt: new Date().toISOString(),
      ...alert,
    };
    const webhookUrl = this.config.get<string>('NOTIFICATION_ALERT_WEBHOOK_URL');
    if (!webhookUrl) {
      this.logger.error(
        JSON.stringify({ ...payload, message: 'Notification alert webhook is not configured' }),
      );
      return;
    }

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
      });
      if (!response.ok) {
        this.logger.error(`Notification alert webhook returned HTTP ${response.status}`);
      }
    } catch (error) {
      const errorCode = error instanceof Error ? error.name : 'UnknownError';
      this.logger.error(`Could not send notification delivery alert (${errorCode})`);
    }
  }
}
