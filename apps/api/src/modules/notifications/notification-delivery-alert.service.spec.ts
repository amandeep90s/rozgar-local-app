import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { NotificationDeliveryAlertService } from '@/modules/notifications/notification-delivery-alert.service.js';

describe('NotificationDeliveryAlertService', () => {
  const config = { get: vi.fn() };
  let service: NotificationDeliveryAlertService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [NotificationDeliveryAlertService, { provide: ConfigService, useValue: config }],
    }).compile();
    service = module.get(NotificationDeliveryAlertService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('sends a bounded alert payload to the configured HTTPS webhook', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    config.get.mockReturnValue('https://alerts.example.com/notification');

    await service.notify({
      channel: 'email',
      outboxId: 'outbox-id',
      attempts: 8,
      errorCode: 'Error',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://alerts.example.com/notification',
      expect.objectContaining({
        method: 'POST',
        redirect: 'error',
        signal: expect.any(AbortSignal),
      }),
    );
    const [, options] = fetchMock.mock.calls[0];
    const payload = JSON.parse(String(options?.body));
    expect(payload).toMatchObject({
      event: 'notification_delivery_failed',
      severity: 'critical',
      service: 'api',
      channel: 'email',
      outboxId: 'outbox-id',
      attempts: 8,
      errorCode: 'Error',
    });
    expect(payload.occurredAt).toEqual(expect.any(String));
  });

  it('logs explicitly when no alert webhook is configured', async () => {
    const errorLog = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchMock);
    config.get.mockReturnValue(undefined);

    await expect(
      service.notify({ channel: 'worker', errorCode: 'DatabaseError' }),
    ).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalledWith(
      expect.stringContaining('Notification alert webhook is not configured'),
    );
  });

  it('logs a failed webhook response without throwing into notification processing', async () => {
    const errorLog = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    config.get.mockReturnValue('https://alerts.example.com/notification');

    await expect(
      service.notify({ channel: 'email', outboxId: 'outbox-id', errorCode: 'Error' }),
    ).resolves.toBeUndefined();

    expect(errorLog).toHaveBeenCalledWith('Notification alert webhook returned HTTP 503');
  });
});
