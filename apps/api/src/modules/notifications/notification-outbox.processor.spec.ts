import { Test } from '@nestjs/testing';
import { EmailDeliveryProvider } from '@/infrastructure/mail/email-delivery.provider.js';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { NotificationDeliveryAlertService } from '@/modules/notifications/notification-delivery-alert.service.js';
import { NotificationOutboxProcessor } from '@/modules/notifications/notification-outbox.processor.js';

const outboxId = '01900000-0000-7000-8000-000000000001';
const outboxEvent = {
  id: outboxId,
  userId: 'user-id',
  type: 'APPLICATION_STATUS_CHANGED',
  title: 'Application status updated',
  body: 'Your application status changed.',
  resourceType: 'JOB_APPLICATION',
  resourceId: outboxId,
  data: { status: 'REVIEWING' },
  attempts: 1,
  processedAt: null,
  failedAt: null,
};

describe('NotificationOutboxProcessor', () => {
  const tx = {
    notificationOutbox: { findUnique: vi.fn(), updateMany: vi.fn() },
    notification: { upsert: vi.fn() },
  };
  const notificationOutbox = { findUnique: vi.fn(), updateMany: vi.fn() };
  const client = {
    $queryRaw: vi.fn(),
    $transaction: vi.fn(),
    notificationOutbox,
  };
  const prisma = { client };
  const emailDelivery = { send: vi.fn() };
  const deliveryAlerts = { notify: vi.fn() };
  let processor: NotificationOutboxProcessor;

  beforeEach(async () => {
    vi.resetAllMocks();
    client.$transaction.mockImplementation((operation) => operation(tx));
    client.$queryRaw
      .mockResolvedValueOnce([{ id: outboxId, attempts: 1 }])
      .mockResolvedValueOnce([]);
    tx.notificationOutbox.findUnique.mockResolvedValue(outboxEvent);
    tx.notification.upsert.mockResolvedValue({});
    tx.notificationOutbox.updateMany.mockResolvedValue({ count: 1 });
    notificationOutbox.updateMany.mockResolvedValue({ count: 1 });
    deliveryAlerts.notify.mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [
        NotificationOutboxProcessor,
        { provide: PrismaService, useValue: prisma },
        { provide: EmailDeliveryProvider, useValue: emailDelivery },
        { provide: NotificationDeliveryAlertService, useValue: deliveryAlerts },
      ],
    }).compile();
    processor = module.get(NotificationOutboxProcessor);
  });

  it('materializes a notification and completes its outbox event atomically', async () => {
    await expect(processor.processPending()).resolves.toBe(1);

    expect(client.$queryRaw).toHaveBeenCalled();
    expect(tx.notification.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { outboxId },
        create: expect.objectContaining({
          outboxId,
          userId: 'user-id',
          type: 'APPLICATION_STATUS_CHANGED',
          data: { status: 'REVIEWING' },
        }),
        update: {},
      }),
    );
    expect(tx.notificationOutbox.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: outboxId, attempts: 1, processedAt: null, failedAt: null },
        data: expect.objectContaining({ processedAt: expect.any(Date), lastError: null }),
      }),
    );
  });

  it('schedules a retry when materializing a notification fails', async () => {
    tx.notification.upsert.mockRejectedValue(new Error('Database unavailable'));
    notificationOutbox.updateMany.mockResolvedValue({ count: 1 });

    await expect(processor.processPending()).resolves.toBe(1);

    expect(notificationOutbox.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: outboxId, attempts: 1, processedAt: null, failedAt: null },
        data: {
          nextAttemptAt: expect.any(Date),
          lastError: 'Error',
        },
      }),
    );
    expect(deliveryAlerts.notify).not.toHaveBeenCalled();
  });

  it('marks an event failed after the configured attempt limit', async () => {
    client.$queryRaw
      .mockResolvedValueOnce([{ id: outboxId, attempts: 8 }])
      .mockResolvedValueOnce([]);
    tx.notificationOutbox.findUnique.mockResolvedValue({ ...outboxEvent, attempts: 8 });
    tx.notification.upsert.mockRejectedValue(new Error('Database unavailable'));
    notificationOutbox.updateMany.mockResolvedValue({ count: 1 });

    await expect(processor.processPending()).resolves.toBe(1);

    expect(notificationOutbox.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: outboxId, attempts: 8, processedAt: null, failedAt: null },
        data: { failedAt: expect.any(Date), lastError: 'Error' },
      }),
    );
    expect(deliveryAlerts.notify).toHaveBeenCalledWith({
      channel: 'in_app',
      outboxId,
      attempts: 8,
      errorCode: 'Error',
    });
  });

  it('sends eligible notification email independently with a stable idempotency key', async () => {
    const emailEvent = {
      id: outboxId,
      type: 'APPLICATION_STATUS_CHANGED',
      title: 'Application status updated',
      body: 'Your application status changed.',
      resourceType: 'JOB_APPLICATION',
      data: { status: 'REVIEWING', jobTitle: 'Designer' },
      emailStatus: 'PENDING',
      emailAttempts: 1,
      user: {
        email: 'seeker@example.com',
        emailVerifiedAt: new Date(),
        status: 'ACTIVE',
        deletedAt: null,
        preferredLanguage: 'pa',
      },
    };
    client.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: outboxId, emailAttempts: 1 }]);
    notificationOutbox.findUnique.mockResolvedValue(emailEvent);

    await expect(processor.processPending()).resolves.toBe(1);

    expect(emailDelivery.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'seeker@example.com',
        subject: 'ਅਰਜ਼ੀ ਦੀ ਸਥਿਤੀ ਅੱਪਡੇਟ ਹੋਈ',
        text: expect.stringContaining('"Designer" ਲਈ ਤੁਹਾਡੀ ਅਰਜ਼ੀ ਦੀ ਸਥਿਤੀ ਹੁਣ ਸਮੀਖਿਆ ਅਧੀਨ ਹੈ।'),
        idempotencyKey: `notification-email-${outboxId}`,
      }),
    );
    expect(notificationOutbox.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: outboxId, emailAttempts: 1, emailStatus: 'PENDING' },
        data: expect.objectContaining({
          emailStatus: 'SENT',
          emailSentAt: expect.any(Date),
          emailLastError: null,
        }),
      }),
    );
    expect(deliveryAlerts.notify).not.toHaveBeenCalled();
  });

  it('retries email failures without undoing in-app notification delivery', async () => {
    const emailEvent = {
      id: outboxId,
      type: 'APPLICATION_STATUS_CHANGED',
      title: 'Application status updated',
      body: 'Your application status changed.',
      resourceType: 'JOB_APPLICATION',
      data: { status: 'REVIEWING', jobTitle: 'Designer' },
      emailStatus: 'PENDING',
      emailAttempts: 1,
      user: {
        email: 'seeker@example.com',
        emailVerifiedAt: new Date(),
        status: 'ACTIVE',
        deletedAt: null,
        preferredLanguage: 'en',
      },
    };
    client.$queryRaw
      .mockResolvedValueOnce([{ id: outboxId, attempts: 1 }])
      .mockResolvedValueOnce([{ id: outboxId, emailAttempts: 1 }]);
    notificationOutbox.findUnique.mockResolvedValue(emailEvent);
    emailDelivery.send.mockRejectedValue(new Error('Provider unavailable'));

    await expect(processor.processPending()).resolves.toBe(2);

    expect(tx.notification.upsert).toHaveBeenCalled();
    expect(tx.notificationOutbox.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ processedAt: expect.any(Date), lastError: null }),
      }),
    );
    expect(notificationOutbox.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: outboxId, emailAttempts: 1, emailStatus: 'PENDING' },
        data: {
          emailNextAttemptAt: expect.any(Date),
          emailLastError: 'Error',
        },
      }),
    );
    expect(deliveryAlerts.notify).not.toHaveBeenCalled();
  });

  it('alerts after email delivery exhausts its retries', async () => {
    const emailEvent = {
      id: outboxId,
      type: 'APPLICATION_STATUS_CHANGED',
      title: 'Application status updated',
      body: 'Your application status changed.',
      resourceType: 'JOB_APPLICATION',
      data: { status: 'REVIEWING' },
      emailStatus: 'PENDING',
      emailAttempts: 8,
      user: {
        email: 'seeker@example.com',
        emailVerifiedAt: new Date(),
        status: 'ACTIVE',
        deletedAt: null,
        preferredLanguage: 'en',
      },
    };
    client.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: outboxId, emailAttempts: 8 }]);
    notificationOutbox.findUnique.mockResolvedValue(emailEvent);
    emailDelivery.send.mockRejectedValue(new Error('Provider unavailable'));

    await expect(processor.processPending()).resolves.toBe(1);

    expect(notificationOutbox.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: outboxId, emailAttempts: 8, emailStatus: 'PENDING' },
        data: {
          emailStatus: 'FAILED',
          emailFailedAt: expect.any(Date),
          emailLastError: 'Error',
        },
      }),
    );
    expect(deliveryAlerts.notify).toHaveBeenCalledWith({
      channel: 'email',
      outboxId,
      attempts: 8,
      errorCode: 'Error',
    });
  });

  it('skips email for inactive or unverified recipients', async () => {
    client.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: outboxId, emailAttempts: 1 }]);
    notificationOutbox.findUnique.mockResolvedValue({
      id: outboxId,
      type: 'APPLICATION_STATUS_CHANGED',
      title: 'Application status updated',
      body: 'Your application status changed.',
      resourceType: 'JOB_APPLICATION',
      data: { status: 'REVIEWING', jobTitle: 'Designer' },
      emailStatus: 'PENDING',
      emailAttempts: 1,
      user: {
        email: 'seeker@example.com',
        emailVerifiedAt: null,
        status: 'ACTIVE',
        deletedAt: null,
        preferredLanguage: 'en',
      },
    });

    await expect(processor.processPending()).resolves.toBe(1);

    expect(emailDelivery.send).not.toHaveBeenCalled();
    expect(notificationOutbox.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { emailStatus: 'SKIPPED', emailLastError: null },
      }),
    );
  });
});
