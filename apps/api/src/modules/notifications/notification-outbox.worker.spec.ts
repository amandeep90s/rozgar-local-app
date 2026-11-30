import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NotificationDeliveryAlertService } from '@/modules/notifications/notification-delivery-alert.service.js';
import { NotificationOutboxWorker } from '@/modules/notifications/notification-outbox.worker.js';
import { NotificationOutboxProcessor } from '@/modules/notifications/notification-outbox.processor.js';

describe('NotificationOutboxWorker', () => {
  const processor = { processPending: vi.fn() };
  const deliveryAlerts = { notify: vi.fn() };
  let worker: NotificationOutboxWorker;

  beforeEach(async () => {
    vi.resetAllMocks();
    processor.processPending.mockRejectedValue(new Error('Database unavailable'));
    deliveryAlerts.notify.mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [
        NotificationOutboxWorker,
        { provide: NotificationOutboxProcessor, useValue: processor },
        { provide: NotificationDeliveryAlertService, useValue: deliveryAlerts },
      ],
    }).compile();
    worker = module.get(NotificationOutboxWorker);
  });

  afterEach(() => {
    worker.onModuleDestroy();
    vi.restoreAllMocks();
  });

  it('alerts monitoring when the outbox poll fails', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    worker.onModuleInit();
    await vi.waitFor(() => expect(deliveryAlerts.notify).toHaveBeenCalledTimes(1));

    expect(deliveryAlerts.notify).toHaveBeenCalledWith({
      channel: 'worker',
      errorCode: 'Error',
    });
  });
});
