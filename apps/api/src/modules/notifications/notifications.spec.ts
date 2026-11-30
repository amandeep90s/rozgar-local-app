import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { notificationsListResponseSchema, notificationsQuerySchema } from '@repo/contracts';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { PrismaNotificationsRepository } from '@/modules/notifications/repositories/prisma-notifications.repository.js';

const notificationId = '01900000-0000-7000-8000-000000000001';

describe('notifications contracts', () => {
  it('defaults pagination and enforces its bounds', () => {
    expect(notificationsQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(notificationsQuerySchema.safeParse({ page: 0 }).success).toBe(false);
    expect(notificationsQuerySchema.safeParse({ pageSize: 101 }).success).toBe(false);
  });
});

describe('PrismaNotificationsRepository', () => {
  const notification = {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    count: vi.fn(),
    updateMany: vi.fn(),
  };
  const prisma = { client: { notification } };
  let repository: PrismaNotificationsRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [PrismaNotificationsRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();
    repository = module.get(PrismaNotificationsRepository);
  });

  it('returns a paginated list and unread count scoped to the current user', async () => {
    notification.findMany.mockResolvedValue([
      {
        id: notificationId,
        type: 'APPLICATION_SUBMITTED',
        title: 'Application submitted',
        body: 'Your application was submitted.',
        resourceType: 'JOB_APPLICATION',
        resourceId: notificationId,
        readAt: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);
    notification.count.mockResolvedValueOnce(11).mockResolvedValueOnce(3);

    const result = await repository.list('user-id', { page: 2, pageSize: 10 });

    expect(notificationsListResponseSchema.safeParse(result).success).toBe(true);
    expect(result).toMatchObject({
      unreadCount: 3,
      pageInfo: { page: 2, pageSize: 10, total: 11, hasNextPage: false },
    });
    expect(notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-id' },
        skip: 10,
        take: 10,
      }),
    );
    expect(notification.count).toHaveBeenNthCalledWith(1, { where: { userId: 'user-id' } });
    expect(notification.count).toHaveBeenNthCalledWith(2, {
      where: { userId: 'user-id', readAt: null },
    });
  });

  it("marks only the authenticated user's notification as read and is idempotent", async () => {
    notification.findFirst.mockResolvedValueOnce({ id: notificationId, readAt: null });
    notification.updateMany.mockResolvedValue({ count: 1 });

    const result = await repository.markRead('user-id', notificationId);

    expect(result).toMatchObject({ id: notificationId, readAt: expect.any(String) });
    expect(notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: notificationId, userId: 'user-id', readAt: null },
      }),
    );

    notification.findFirst.mockResolvedValueOnce({
      id: notificationId,
      readAt: new Date('2026-01-02T00:00:00.000Z'),
    });
    await expect(repository.markRead('user-id', notificationId)).resolves.toEqual({
      id: notificationId,
      readAt: '2026-01-02T00:00:00.000Z',
    });
    expect(notification.updateMany).toHaveBeenCalledTimes(1);
  });

  it("does not expose or update another user's notification", async () => {
    notification.findFirst.mockResolvedValue(null);

    await expect(repository.markRead('user-id', notificationId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(notification.updateMany).not.toHaveBeenCalled();
  });

  it('marks all unread notifications for only the authenticated user', async () => {
    notification.updateMany.mockResolvedValue({ count: 2 });

    await expect(repository.markAllRead('user-id')).resolves.toMatchObject({
      updatedCount: 2,
      readAt: expect.any(String),
    });
    expect(notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-id', readAt: null },
        data: { readAt: expect.any(Date) },
      }),
    );
  });
});
