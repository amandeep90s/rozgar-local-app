import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createReportSchema } from '@repo/contracts';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { PrismaReportSubmissionRepository } from '@/modules/reports/repositories/prisma-report-submission.repository.js';
import { ReportSubmissionService } from '@/modules/reports/services/report-submission.service.js';

const jobId = '01900000-0000-7000-8000-000000000001';
const employerId = '01900000-0000-7000-8000-000000000002';
const reportId = '01900000-0000-7000-8000-000000000003';

describe('ReportSubmissionService', () => {
  it('uses the concrete repository provider and forwards the report', async () => {
    const report = { id: reportId, status: 'OPEN', createdAt: '2026-01-01T00:00:00.000Z' };
    const repository = { create: vi.fn().mockResolvedValue(report) };
    const module = await Test.createTestingModule({
      providers: [
        ReportSubmissionService,
        { provide: PrismaReportSubmissionRepository, useValue: repository },
      ],
    }).compile();
    const input = { target: { type: 'JOB' as const, id: jobId }, reason: 'FAKE_JOB' as const };

    await expect(module.get(ReportSubmissionService).create('reporter-id', input)).resolves.toEqual(
      report,
    );
    expect(repository.create).toHaveBeenCalledWith('reporter-id', input);
  });
});

describe('report submission validation', () => {
  it('requires one supported target and reason and limits optional details', () => {
    expect(
      createReportSchema.safeParse({
        target: { type: 'JOB', id: jobId },
        reason: 'FAKE_JOB',
      }).success,
    ).toBe(true);
    expect(
      createReportSchema.safeParse({
        target: { type: 'JOB', id: jobId },
        reason: 'UNSUPPORTED',
      }).success,
    ).toBe(false);
    expect(
      createReportSchema.safeParse({
        target: { type: 'JOB', id: jobId, targetUserId: employerId },
        reason: 'FAKE_JOB',
      }).success,
    ).toBe(false);
    expect(
      createReportSchema.safeParse({
        target: { type: 'JOB', id: jobId },
        reason: 'FAKE_JOB',
        description: 'x'.repeat(2001),
      }).success,
    ).toBe(false);
  });
});

describe('PrismaReportSubmissionRepository', () => {
  const tx = {
    job: { findFirst: vi.fn() },
    employerProfile: { findFirst: vi.fn() },
    user: { findUnique: vi.fn() },
    report: { create: vi.fn() },
    auditLog: { create: vi.fn() },
  };
  const prisma = { client: { $transaction: vi.fn() } };
  let repository: PrismaReportSubmissionRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.client.$transaction.mockImplementation((operation) => operation(tx));
    tx.report.create.mockResolvedValue({
      id: reportId,
      status: 'OPEN',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    const module = await Test.createTestingModule({
      providers: [PrismaReportSubmissionRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();
    repository = module.get(PrismaReportSubmissionRepository);
  });

  it('submits a report on a publicly visible job and records the submission', async () => {
    tx.job.findFirst.mockResolvedValue({
      id: jobId,
      employer: { userId: 'employer-user-id' },
    });

    await expect(
      repository.create('reporter-id', {
        target: { type: 'JOB', id: jobId },
        reason: 'FAKE_JOB',
        description: 'The location does not match the listing.',
      }),
    ).resolves.toEqual({
      id: reportId,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    expect(tx.job.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: jobId,
          status: 'PUBLISHED',
          employer: {
            is: {
              verificationStatus: 'VERIFIED',
              user: { is: { status: 'ACTIVE', deletedAt: null } },
            },
          },
          OR: [{ expiresAt: null }, { expiresAt: { gt: expect.any(Date) } }],
        }),
      }),
    );
    expect(tx.report.create).toHaveBeenCalledWith({
      data: {
        reporterId: 'reporter-id',
        targetJobId: jobId,
        targetEmployerId: null,
        targetUserId: null,
        reason: 'FAKE_JOB',
        description: 'The location does not match the listing.',
      },
      select: { id: true, status: true, createdAt: true },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'reporter-id',
          action: 'REPORT_SUBMITTED',
          entityType: 'REPORT',
          entityId: reportId,
        }),
      }),
    );
  });

  it('supports verified employer targets and rejects self-reporting', async () => {
    tx.employerProfile.findFirst.mockResolvedValue({
      id: employerId,
      userId: 'other-user-id',
    });
    await repository.create('reporter-id', {
      target: { type: 'EMPLOYER', id: employerId },
      reason: 'IMPERSONATION',
    });
    expect(tx.report.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ targetEmployerId: employerId }),
      }),
    );
    expect(tx.employerProfile.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: employerId, verificationStatus: 'VERIFIED' },
      }),
    );

    tx.employerProfile.findFirst.mockResolvedValue({
      id: employerId,
      userId: 'reporter-id',
    });
    await expect(
      repository.create('reporter-id', {
        target: { type: 'EMPLOYER', id: employerId },
        reason: 'OTHER',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('supports reporting another active user account', async () => {
    const userId = '01900000-0000-7000-8000-000000000004';
    tx.user.findUnique.mockResolvedValue({ id: userId, status: 'ACTIVE' });

    await repository.create('reporter-id', {
      target: { type: 'USER', id: userId },
      reason: 'IMPERSONATION',
    });

    expect(tx.report.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ targetUserId: userId }),
      }),
    );

    tx.user.findUnique.mockResolvedValue({ id: 'reporter-id', status: 'ACTIVE' });
    const reportCount = tx.report.create.mock.calls.length;
    await expect(
      repository.create('reporter-id', {
        target: { type: 'USER', id: 'reporter-id' },
        reason: 'OTHER',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.report.create).toHaveBeenCalledTimes(reportCount);
  });

  it('rejects missing and private job targets', async () => {
    tx.job.findFirst.mockResolvedValue(null);
    await expect(
      repository.create('reporter-id', {
        target: { type: 'JOB', id: jobId },
        reason: 'SPAM',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(tx.report.create).not.toHaveBeenCalled();
  });
});
