import { Test } from '@nestjs/testing';
import { createApplicationSchema, updateApplicationStatusSchema } from '@repo/contracts';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import {
  ApplicationProfileIncompleteError,
  ApplicationStatusTransitionError,
  ApplicationWithdrawNotAllowedError,
} from '@/modules/applications/application-errors.js';
import { PrismaApplicationRepository } from '@/modules/applications/prisma-application.repository.js';

describe('PrismaApplicationRepository', () => {
  const tx = {
    seekerProfile: { findUnique: vi.fn() },
    $queryRaw: vi.fn(),
    job: { findFirst: vi.fn() },
    jobApplication: {
      create: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    applicationStatusHistory: { create: vi.fn() },
    notificationOutbox: { createMany: vi.fn() },
  };
  const prisma = { client: { $transaction: vi.fn() } };
  let repository: PrismaApplicationRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.client.$transaction.mockImplementation((operation) => operation(tx));
    tx.seekerProfile.findUnique.mockResolvedValue({
      id: 'seeker-profile-id',
      completedAt: new Date(),
    });
    tx.job.findFirst.mockResolvedValue({
      id: 'job-id',
      title: 'Cook',
      employer: { userId: 'employer-user-id' },
    });
    tx.jobApplication.create.mockResolvedValue({
      id: 'application-id',
      status: 'APPLIED',
      appliedAt: new Date('2026-11-28T00:00:00.000Z'),
    });
    tx.jobApplication.updateMany.mockResolvedValue({ count: 1 });
    tx.applicationStatusHistory.create.mockResolvedValue({});
    const module = await Test.createTestingModule({
      providers: [PrismaApplicationRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();
    repository = module.get(PrismaApplicationRepository);
  });

  it('accepts a message and rejects client-selected application statuses', () => {
    expect(createApplicationSchema.safeParse({ coverMessage: 'Interested.' }).success).toBe(true);
    expect(createApplicationSchema.safeParse({ status: 'HIRED' }).success).toBe(false);
    expect(updateApplicationStatusSchema.safeParse({ status: 'REVIEWING' }).success).toBe(true);
    expect(updateApplicationStatusSchema.safeParse({ status: 'APPLIED' }).success).toBe(false);
    expect(updateApplicationStatusSchema.safeParse({ status: 'WITHDRAWN' }).success).toBe(false);
  });

  it('requires a completed seeker profile before creating an application', async () => {
    tx.seekerProfile.findUnique.mockResolvedValue({
      id: 'seeker-profile-id',
      completedAt: null,
    });
    await expect(repository.apply('seeker-user-id', 'job-id', {})).rejects.toBeInstanceOf(
      ApplicationProfileIncompleteError,
    );
    expect(tx.jobApplication.create).not.toHaveBeenCalled();
  });

  it('creates the application, initial history, and notification events atomically', async () => {
    await expect(
      repository.apply('seeker-user-id', 'job-id', { coverMessage: 'I am interested.' }),
    ).resolves.toMatchObject({ id: 'application-id', status: 'APPLIED' });
    expect(tx.jobApplication.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          jobId: 'job-id',
          seekerProfileId: 'seeker-profile-id',
          coverMessage: 'I am interested.',
          statusHistory: {
            create: {
              oldStatus: null,
              newStatus: 'APPLIED',
              changedById: 'seeker-user-id',
            },
          },
        }),
      }),
    );
    expect(tx.notificationOutbox.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ userId: 'seeker-user-id', type: 'APPLICATION_SUBMITTED' }),
        expect.objectContaining({
          userId: 'employer-user-id',
          type: 'NEW_APPLICATION_RECEIVED',
        }),
      ]),
    });
  });

  it.each(['APPLIED', 'REVIEWING'] as const)(
    'allows a seeker to withdraw an application in %s status',
    async (status) => {
      tx.jobApplication.findFirst.mockResolvedValue({
        id: 'application-id',
        status,
        appliedAt: new Date('2026-11-28T00:00:00.000Z'),
        job: { title: 'Cook' },
      });

      await expect(repository.withdraw('seeker-user-id', 'application-id')).resolves.toMatchObject({
        id: 'application-id',
        status: 'WITHDRAWN',
      });
      expect(tx.jobApplication.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: 'application-id',
            status: { in: ['APPLIED', 'REVIEWING'] },
          },
        }),
      );
      expect(tx.applicationStatusHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ oldStatus: status, newStatus: 'WITHDRAWN' }),
      });
    },
  );

  it('does not allow a seeker to withdraw after review has progressed', async () => {
    tx.jobApplication.findFirst.mockResolvedValue({
      id: 'application-id',
      status: 'SHORTLISTED',
      appliedAt: new Date('2026-11-28T00:00:00.000Z'),
      job: { title: 'Cook' },
    });

    await expect(repository.withdraw('seeker-user-id', 'application-id')).rejects.toBeInstanceOf(
      ApplicationWithdrawNotAllowedError,
    );
    expect(tx.jobApplication.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    ['APPLIED', 'REVIEWING'],
    ['APPLIED', 'REJECTED'],
    ['REVIEWING', 'SHORTLISTED'],
    ['REVIEWING', 'REJECTED'],
    ['SHORTLISTED', 'CONTACTED'],
    ['SHORTLISTED', 'REJECTED'],
    ['CONTACTED', 'HIRED'],
    ['CONTACTED', 'REJECTED'],
  ] as const)('allows the transition %s -> %s', async (currentStatus, nextStatus) => {
    tx.jobApplication.findFirst.mockResolvedValue({
      id: 'application-id',
      status: currentStatus,
      appliedAt: new Date('2026-11-28T00:00:00.000Z'),
      seeker: { userId: 'seeker-user-id' },
      job: { title: 'Cook' },
    });

    await expect(
      repository.updateStatus('employer-user-id', 'application-id', { status: nextStatus }),
    ).resolves.toMatchObject({ status: nextStatus });
  });

  it.each([
    ['APPLIED', 'SHORTLISTED'],
    ['REVIEWING', 'CONTACTED'],
    ['SHORTLISTED', 'HIRED'],
    ['HIRED', 'REJECTED'],
  ] as const)('rejects the transition %s -> %s', async (currentStatus, nextStatus) => {
    tx.jobApplication.findFirst.mockResolvedValue({
      id: 'application-id',
      status: currentStatus,
      appliedAt: new Date('2026-11-28T00:00:00.000Z'),
      seeker: { userId: 'seeker-user-id' },
      job: { title: 'Cook' },
    });

    await expect(
      repository.updateStatus('employer-user-id', 'application-id', { status: nextStatus }),
    ).rejects.toBeInstanceOf(ApplicationStatusTransitionError);
    expect(tx.jobApplication.updateMany).not.toHaveBeenCalled();
  });
});
