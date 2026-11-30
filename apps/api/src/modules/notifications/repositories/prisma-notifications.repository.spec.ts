import { Test } from '@nestjs/testing';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { PrismaNotificationsRepository } from '@/modules/notifications/repositories/prisma-notifications.repository.js';

describe('PrismaNotificationsRepository', () => {
  const createdAt = new Date('2026-11-30T00:00:00.000Z');
  const prisma = {
    client: {
      notification: {
        findMany: vi.fn(),
        count: vi.fn(),
      },
      user: { findUnique: vi.fn() },
    },
  };
  let repository: PrismaNotificationsRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.client.notification.findMany.mockResolvedValue([
      {
        id: '01900000-0000-7000-8000-000000000001',
        type: 'APPLICATION_STATUS_CHANGED',
        title: 'Application status updated',
        body: 'Your application status changed.',
        resourceType: 'JOB_APPLICATION',
        resourceId: '01900000-0000-7000-8000-000000000002',
        data: { status: 'REVIEWING', jobTitle: 'Designer' },
        readAt: null,
        createdAt,
      },
    ]);
    prisma.client.notification.count.mockResolvedValue(1);
    prisma.client.user.findUnique.mockResolvedValue({ preferredLanguage: 'hi' });

    const module = await Test.createTestingModule({
      providers: [PrismaNotificationsRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();
    repository = module.get(PrismaNotificationsRepository);
  });

  it('returns localized content without exposing internal template data', async () => {
    const response = await repository.list('user-id', { page: 1, pageSize: 20 });

    expect(response.items[0]).toMatchObject({
      type: 'APPLICATION_STATUS_CHANGED',
      title: 'आवेदन की स्थिति अपडेट हुई',
      body: '"Designer" के लिए आपके आवेदन की स्थिति अब समीक्षा में है।',
      resourceType: 'JOB_APPLICATION',
    });
    expect(response.items[0]).not.toHaveProperty('data');
    expect(prisma.client.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-id' },
      select: { preferredLanguage: true },
    });
  });
});
