import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@repo/db/generated';
import { EmailDeliveryProvider } from '@/infrastructure/mail/email-delivery.provider.js';
import { createNotificationEmail } from '@/infrastructure/mail/templates/auth-email.templates.js';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { NotificationDeliveryAlertService } from '@/modules/notifications/notification-delivery-alert.service.js';
import {
  getNotificationEmailFooter,
  localizeNotificationContent,
} from '@/modules/notifications/notification-content.js';

const batchSize = 20;
const maxAttempts = 8;
const leaseMilliseconds = 5 * 60_000;

type NotificationOutboxClaim = { id: string; attempts: number };
type NotificationEmailClaim = { id: string; emailAttempts: number };

@Injectable()
export class NotificationOutboxProcessor {
  private readonly logger = new Logger(NotificationOutboxProcessor.name);
  private processing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailDelivery: EmailDeliveryProvider,
    private readonly deliveryAlerts: NotificationDeliveryAlertService,
  ) {}

  async processPending(): Promise<number> {
    if (this.processing) return 0;
    this.processing = true;
    try {
      const claims = await this.claimBatch();
      for (const claim of claims) {
        try {
          await this.deliver(claim);
        } catch (error) {
          await this.scheduleRetry(claim, error);
        }
      }

      const emailClaims = await this.claimEmailBatch();
      for (const claim of emailClaims) {
        try {
          await this.deliverEmail(claim);
        } catch (error) {
          await this.scheduleEmailRetry(claim, error);
        }
      }
      return claims.length + emailClaims.length;
    } finally {
      this.processing = false;
    }
  }

  private claimEmailBatch() {
    return this.prisma.client.$queryRaw<NotificationEmailClaim[]>`
      WITH available AS (
        SELECT "id"
        FROM "notification_outbox"
        WHERE "emailStatus" = 'PENDING'
          AND "emailNextAttemptAt" <= NOW()
        ORDER BY "createdAt", "id"
        FOR UPDATE SKIP LOCKED
        LIMIT ${batchSize}
      )
      UPDATE "notification_outbox" AS outbox
      SET "emailAttempts" = outbox."emailAttempts" + 1,
          "emailNextAttemptAt" = NOW() + ${leaseMilliseconds} * INTERVAL '1 millisecond'
      FROM available
      WHERE outbox."id" = available."id"
      RETURNING outbox."id", outbox."emailAttempts"
    `;
  }

  private claimBatch() {
    return this.prisma.client.$queryRaw<NotificationOutboxClaim[]>`
      WITH available AS (
        SELECT "id"
        FROM "notification_outbox"
        WHERE "processedAt" IS NULL
          AND "failedAt" IS NULL
          AND "nextAttemptAt" <= NOW()
        ORDER BY "createdAt", "id"
        FOR UPDATE SKIP LOCKED
        LIMIT ${batchSize}
      )
      UPDATE "notification_outbox" AS outbox
      SET "attempts" = outbox."attempts" + 1,
          "nextAttemptAt" = NOW() + ${leaseMilliseconds} * INTERVAL '1 millisecond'
      FROM available
      WHERE outbox."id" = available."id"
      RETURNING outbox."id", outbox."attempts"
    `;
  }

  private async deliverEmail(claim: NotificationEmailClaim) {
    const event = await this.prisma.client.notificationOutbox.findUnique({
      where: { id: claim.id },
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        resourceType: true,
        data: true,
        emailStatus: true,
        emailAttempts: true,
        user: {
          select: {
            email: true,
            emailVerifiedAt: true,
            status: true,
            deletedAt: true,
            preferredLanguage: true,
          },
        },
      },
    });
    if (!event || event.emailStatus !== 'PENDING' || event.emailAttempts !== claim.emailAttempts) {
      return;
    }

    if (event.user.status !== 'ACTIVE' || event.user.deletedAt || !event.user.emailVerifiedAt) {
      await this.updateEmailStatus(claim, 'SKIPPED', { emailLastError: null });
      return;
    }

    const localized = localizeNotificationContent(event, event.user.preferredLanguage);
    const content = createNotificationEmail({
      ...localized,
      footer: getNotificationEmailFooter(event.user.preferredLanguage),
    });
    const subject = localized.title
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 200);
    await this.emailDelivery.send({
      to: event.user.email,
      subject: subject || 'RozgarLocal notification',
      ...content,
      idempotencyKey: `notification-email-${event.id}`,
    });
    await this.updateEmailStatus(claim, 'SENT', {
      emailSentAt: new Date(),
      emailLastError: null,
    });
  }

  private async deliver(claim: NotificationOutboxClaim) {
    await this.prisma.client.$transaction(async (tx) => {
      const event = await tx.notificationOutbox.findUnique({
        where: { id: claim.id },
      });
      if (!event || event.processedAt || event.failedAt || event.attempts !== claim.attempts) {
        return;
      }

      await tx.notification.upsert({
        where: { outboxId: event.id },
        create: {
          outboxId: event.id,
          userId: event.userId,
          type: event.type,
          title: event.title,
          body: event.body,
          resourceType: event.resourceType,
          resourceId: event.resourceId,
          ...(event.data === null ? {} : { data: event.data as Prisma.InputJsonValue }),
        },
        update: {},
      });

      const completed = await tx.notificationOutbox.updateMany({
        where: {
          id: event.id,
          attempts: claim.attempts,
          processedAt: null,
          failedAt: null,
        },
        data: { processedAt: new Date(), lastError: null },
      });
      if (completed.count !== 1) {
        throw new Error('Notification outbox event changed while delivering');
      }
    });
  }

  private async scheduleRetry(claim: NotificationOutboxClaim, error: unknown) {
    const now = new Date();
    const errorCode = this.errorCode(error);
    const terminal = claim.attempts >= maxAttempts;
    const delaySeconds = this.retryDelaySeconds(claim.attempts);
    const result = await this.prisma.client.notificationOutbox.updateMany({
      where: {
        id: claim.id,
        attempts: claim.attempts,
        processedAt: null,
        failedAt: null,
      },
      data: terminal
        ? { failedAt: now, lastError: errorCode }
        : {
            nextAttemptAt: new Date(now.getTime() + delaySeconds * 1000),
            lastError: errorCode,
          },
    });
    if (result.count !== 1) return;

    const context = `Notification outbox event ${claim.id} failed on attempt ${claim.attempts} (${errorCode})`;
    if (terminal) {
      this.logger.error(`${context}; retries exhausted`);
      await this.deliveryAlerts.notify({
        channel: 'in_app',
        outboxId: claim.id,
        attempts: claim.attempts,
        errorCode,
      });
    } else {
      this.logger.warn(`${context}; retry scheduled in ${delaySeconds}s`);
    }
  }

  private async scheduleEmailRetry(claim: NotificationEmailClaim, error: unknown) {
    const now = new Date();
    const errorCode = this.errorCode(error);
    const terminal = claim.emailAttempts >= maxAttempts;
    const delaySeconds = this.retryDelaySeconds(claim.emailAttempts);
    const result = await this.prisma.client.notificationOutbox.updateMany({
      where: {
        id: claim.id,
        emailAttempts: claim.emailAttempts,
        emailStatus: 'PENDING',
      },
      data: terminal
        ? { emailStatus: 'FAILED', emailFailedAt: now, emailLastError: errorCode }
        : {
            emailNextAttemptAt: new Date(now.getTime() + delaySeconds * 1000),
            emailLastError: errorCode,
          },
    });
    if (result.count !== 1) return;

    const context = `Notification email ${claim.id} failed on attempt ${claim.emailAttempts} (${errorCode})`;
    if (terminal) {
      this.logger.error(`${context}; retries exhausted`);
      await this.deliveryAlerts.notify({
        channel: 'email',
        outboxId: claim.id,
        attempts: claim.emailAttempts,
        errorCode,
      });
    } else {
      this.logger.warn(`${context}; retry scheduled in ${delaySeconds}s`);
    }
  }

  private async updateEmailStatus(
    claim: NotificationEmailClaim,
    emailStatus: 'SENT' | 'SKIPPED',
    data: { emailSentAt?: Date; emailLastError: string | null },
  ) {
    const result = await this.prisma.client.notificationOutbox.updateMany({
      where: {
        id: claim.id,
        emailAttempts: claim.emailAttempts,
        emailStatus: 'PENDING',
      },
      data: { emailStatus, ...data },
    });
    if (result.count !== 1) {
      throw new Error('Notification email outbox event changed while delivering');
    }
  }

  private errorCode(error: unknown) {
    return (error instanceof Error ? error.name : 'UnknownError').slice(0, 100);
  }

  private retryDelaySeconds(attempts: number) {
    return Math.min(30 * 2 ** (attempts - 1), 60 * 60);
  }
}
