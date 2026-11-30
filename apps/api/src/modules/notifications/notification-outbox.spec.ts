import type { Prisma } from '@repo/db/generated';
import { enqueueNotifications } from '@/modules/notifications/notification-outbox.js';

describe('enqueueNotifications', () => {
  it('queues email only for critical notification types', async () => {
    const createMany = vi.fn();
    const tx = {
      notificationOutbox: { createMany },
    } as unknown as Prisma.TransactionClient;

    await enqueueNotifications(tx, [
      {
        userId: 'user-id',
        type: 'NEW_APPLICATION_RECEIVED',
        title: 'New application',
        body: 'A new application arrived.',
      },
      {
        userId: 'user-id',
        type: 'SYSTEM',
        title: 'Report reviewed',
        body: 'Your report has been reviewed.',
        resourceType: 'REPORT',
      },
      {
        userId: 'user-id',
        type: 'SYSTEM',
        title: 'Job restored',
        body: 'Your job was restored.',
        resourceType: 'JOB',
      },
      {
        userId: 'user-id',
        type: 'SYSTEM',
        title: 'General notice',
        body: 'A general notice.',
      },
    ]);

    expect(createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ type: 'NEW_APPLICATION_RECEIVED', emailStatus: 'PENDING' }),
        expect.objectContaining({ type: 'SYSTEM', resourceType: 'REPORT', emailStatus: 'PENDING' }),
        expect.objectContaining({ title: 'Job restored', emailStatus: 'PENDING' }),
        expect.objectContaining({ title: 'General notice', emailStatus: 'NOT_REQUIRED' }),
      ],
    });
  });
});
