import { RequestMethod, ServiceUnavailableException } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';
import { accountDeletionBlockersSchema } from '@repo/contracts';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { AccountDeletionController } from '@/modules/account-deletion/account-deletion.controller.js';
import { PrismaAccountDeletionRepository } from '@/modules/account-deletion/repositories/prisma-account-deletion.repository.js';
import { AccountDeletionService } from '@/modules/account-deletion/services/account-deletion.service.js';

const userId = '01900000-0000-7000-8000-000000000001';
const exampleId = '01900000-0000-7000-8000-000000000002';

describe('PrismaAccountDeletionRepository', () => {
  const tx = {
    user: { findFirst: vi.fn(), update: vi.fn() },
    job: { count: vi.fn(), findMany: vi.fn() },
    jobApplication: { count: vi.fn(), findMany: vi.fn() },
  };
  const client = { $transaction: vi.fn() };
  const prisma = { client };
  let repository: PrismaAccountDeletionRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    client.$transaction.mockImplementation((operation) => operation(tx));
    const module = await Test.createTestingModule({
      providers: [PrismaAccountDeletionRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();
    repository = module.get(PrismaAccountDeletionRepository);
  });

  it('rejects direct deletion without creating a request or changing access', () => {
    const service = new AccountDeletionService(repository);
    const controller = new AccountDeletionController(service);

    expect(Reflect.getMetadata(PATH_METADATA, controller.deleteAccount)).toBe('/');
    expect(Reflect.getMetadata(METHOD_METADATA, controller.deleteAccount)).toBe(RequestMethod.POST);
    const routes = Object.values(
      Object.getOwnPropertyDescriptors(AccountDeletionController.prototype),
    )
      .map((descriptor) => descriptor.value)
      .filter(
        (handler) => typeof handler === 'function' && Reflect.hasMetadata(METHOD_METADATA, handler),
      )
      .map((handler) => ({
        method: Reflect.getMetadata(METHOD_METADATA, handler),
        path: Reflect.getMetadata(PATH_METADATA, handler),
      }));
    expect(routes).toEqual([
      { method: RequestMethod.GET, path: 'blockers' },
      { method: RequestMethod.POST, path: '/' },
    ]);
    expect(() => controller.deleteAccount()).toThrow(ServiceUnavailableException);
    expect(client.$transaction).not.toHaveBeenCalled();
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it('counts only the user-owned jobs and applications that block deletion', async () => {
    tx.job.count.mockResolvedValue(2);
    tx.jobApplication.count.mockResolvedValueOnce(3).mockResolvedValueOnce(4);
    tx.job.findMany.mockResolvedValue([{ id: exampleId, title: 'Cook', status: 'PENDING_REVIEW' }]);
    tx.jobApplication.findMany.mockResolvedValue([
      { id: exampleId, job: { title: 'Driver' }, status: 'CONTACTED' },
    ]);

    const result = await repository.getBlockers(userId);

    expect(accountDeletionBlockersSchema.parse(result)).toEqual({
      openJobs: 2,
      withdrawableApplications: 3,
      applicationsRequiringSupport: 4,
      jobExamples: [{ id: exampleId, title: 'Cook', status: 'PENDING_REVIEW' }],
      applicationExamples: [{ id: exampleId, title: 'Driver', status: 'CONTACTED' }],
    });
    expect(tx.job.count).toHaveBeenCalledWith({
      where: {
        employer: { is: { userId } },
        status: { in: ['PUBLISHED', 'PAUSED', 'PENDING_REVIEW'] },
      },
    });
    expect(tx.jobApplication.count).toHaveBeenNthCalledWith(1, {
      where: {
        seeker: { is: { userId } },
        status: { in: ['APPLIED', 'REVIEWING'] },
      },
    });
    expect(tx.jobApplication.count).toHaveBeenNthCalledWith(2, {
      where: {
        seeker: { is: { userId } },
        status: { in: ['SHORTLISTED', 'CONTACTED'] },
      },
    });
    expect(tx.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          employer: { is: { userId } },
          status: { in: ['PUBLISHED', 'PAUSED', 'PENDING_REVIEW'] },
        },
        take: 5,
      }),
    );
    expect(tx.jobApplication.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          seeker: { is: { userId } },
          status: { in: ['APPLIED', 'REVIEWING', 'SHORTLISTED', 'CONTACTED'] },
        },
        take: 5,
      }),
    );
    expect(client.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'RepeatableRead',
    });
  });

  it('returns empty examples when there are no blockers', async () => {
    tx.job.count.mockResolvedValue(0);
    tx.jobApplication.count.mockResolvedValue(0);
    tx.job.findMany.mockResolvedValue([]);
    tx.jobApplication.findMany.mockResolvedValue([]);

    await expect(repository.getBlockers(userId)).resolves.toEqual({
      openJobs: 0,
      withdrawableApplications: 0,
      applicationsRequiringSupport: 0,
      jobExamples: [],
      applicationExamples: [],
    });
  });
});
