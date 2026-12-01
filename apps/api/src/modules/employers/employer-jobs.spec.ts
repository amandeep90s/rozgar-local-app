import { Test } from '@nestjs/testing';
import {
  employerJobCreateSchema,
  employerJobUpdateSchema,
  publicJobsQuerySchema,
  publicSkillsQuerySchema,
} from '@repo/contracts';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import {
  EmployerJobConflictError,
  EmployerJobAccountInactiveError,
  EmployerJobInputError,
  EmployerJobNotFoundError,
  JobProfileIncompleteError,
  JobVerificationRequiredError,
} from '@/modules/employers/employer-jobs-errors.js';
import { PrismaEmployerJobsRepository } from '@/modules/employers/repositories/prisma-employer-jobs.repository.js';
import { PrismaPublicJobsRepository } from '@/modules/employers/repositories/prisma-public-jobs.repository.js';

const draft = { title: 'Cook', description: 'Prepare meals', employmentType: 'FULL_TIME' } as const;

describe('employer job request validation', () => {
  it('accepts a draft but rejects server-managed fields and duplicate skills', () => {
    const skillId = '01900000-0000-7000-8000-000000000001';
    expect(employerJobCreateSchema.safeParse(draft).success).toBe(true);
    expect(employerJobCreateSchema.safeParse({ ...draft, status: 'PUBLISHED' }).success).toBe(
      false,
    );
    expect(employerJobUpdateSchema.safeParse({ employerId: skillId }).success).toBe(false);
    expect(employerJobUpdateSchema.safeParse({ skillIds: [skillId, skillId] }).success).toBe(false);
  });

  describe('Public jobs request validation', () => {
    it('accepts search filters and rejects an invalid salary range', () => {
      expect(
        publicJobsQuerySchema.safeParse({
          keyword: 'cook',
          cityName: 'Ludhiana',
          employmentType: 'FULL_TIME',
        }).success,
      ).toBe(true);
      expect(publicJobsQuerySchema.safeParse({ salaryMin: 30000, salaryMax: 20000 }).success).toBe(
        false,
      );
    });

    it('validates paginated skill searches and selected skill IDs', () => {
      const skillId = '01900000-0000-7000-8000-000000000001';
      expect(publicSkillsQuerySchema.safeParse({ search: 'cook' }).success).toBe(true);
      expect(publicSkillsQuerySchema.safeParse({ skillIds: `${skillId},${skillId}` }).success).toBe(
        false,
      );
      expect(publicSkillsQuerySchema.safeParse({ skillIds: 'not-a-uuid' }).success).toBe(false);
    });
  });

  describe('PrismaPublicJobsRepository', () => {
    const prisma = {
      client: {
        job: { findMany: vi.fn(), count: vi.fn(), findFirst: vi.fn() },
        jobCategory: { findMany: vi.fn() },
        skill: { findMany: vi.fn(), count: vi.fn() },
      },
    };
    let repository: PrismaPublicJobsRepository;

    beforeEach(async () => {
      vi.resetAllMocks();
      prisma.client.job.findMany.mockResolvedValue([]);
      prisma.client.job.count.mockResolvedValue(0);
      prisma.client.skill.findMany.mockResolvedValue([]);
      prisma.client.skill.count.mockResolvedValue(0);
      const module = await Test.createTestingModule({
        providers: [PrismaPublicJobsRepository, { provide: PrismaService, useValue: prisma }],
      }).compile();
      repository = module.get(PrismaPublicJobsRepository);
    });

    it('queries only published, verified, unexpired jobs owned by active accounts', async () => {
      const result = await repository.list({
        page: 1,
        pageSize: 20,
        sort: 'NEWEST',
      });
      expect(result.items).toEqual([]);
      const where = prisma.client.job.findMany.mock.calls[0][0].where;
      expect(where.AND).toContainEqual({
        status: 'PUBLISHED',
        employer: {
          is: {
            verificationStatus: 'VERIFIED',
            user: { is: { status: 'ACTIVE', deletedAt: null } },
          },
        },
      });
      expect(where.AND).toContainEqual({
        OR: [{ expiresAt: null }, { expiresAt: { gt: expect.any(Date) } }],
      });
    });

    it('returns paginated active skill options for employer job forms', async () => {
      prisma.client.skill.findMany.mockResolvedValue([{ id: 'skill-id', name: 'Cooking' }]);
      prisma.client.skill.count.mockResolvedValue(31);

      const result = await repository.skills({ page: 1, pageSize: 30, search: 'cook' });

      expect(result.items).toEqual([{ id: 'skill-id', name: 'Cooking' }]);
      expect(result.pageInfo).toEqual({
        page: 1,
        pageSize: 30,
        total: 31,
        hasNextPage: true,
      });
      expect(prisma.client.skill.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isActive: true, name: { contains: 'cook', mode: 'insensitive' } },
          skip: 0,
          take: 30,
        }),
      );
    });

    it('returns selected skill labels when editing a job', async () => {
      const ids = ['01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-000000000002'];
      prisma.client.skill.findMany.mockResolvedValue([{ id: ids[0], name: 'Cooking' }]);

      const result = await repository.skills({
        page: 1,
        pageSize: 2,
        skillIds: ids.join(','),
      });

      expect(result.items).toEqual([{ id: ids[0], name: 'Cooking' }]);
      expect(result.pageInfo.hasNextPage).toBe(false);
      expect(prisma.client.skill.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: { in: ids } } }),
      );
      expect(prisma.client.skill.count).not.toHaveBeenCalled();
    });

    it('does not expose private employer contact details', async () => {
      prisma.client.job.findFirst.mockResolvedValue({
        id: '01900000-0000-7000-8000-000000000001',
        title: 'Cook',
        description: 'Prepare meals',
        responsibilities: null,
        employmentType: 'FULL_TIME',
        workMode: 'ON_SITE',
        experienceLevel: 'NO_EXPERIENCE',
        salaryMin: null,
        salaryMax: null,
        salaryPeriod: 'MONTH',
        isSalaryNegotiable: false,
        openings: 1,
        addressLine: null,
        localityName: null,
        cityName: 'Ludhiana',
        districtName: null,
        stateName: 'Punjab',
        postalCode: null,
        workingHours: null,
        shiftDetails: null,
        isUrgent: false,
        publishedAt: new Date(),
        expiresAt: null,
        category: null,
        skills: [],
        employer: {
          id: '01900000-0000-7000-8000-000000000002',
          businessName: 'Example Shop',
          employerType: 'SHOP',
          showEmail: false,
          showPhone: false,
          verificationStatus: 'VERIFIED',
          businessPhone: '9999999999',
          user: { email: 'private@example.com' },
        },
      });
      const result = await repository.findById('01900000-0000-7000-8000-000000000001');
      expect(result.employer).toMatchObject({ email: null, phone: null });
    });
  });
});

describe('PrismaEmployerJobsRepository', () => {
  const tx = {
    $queryRaw: vi.fn(),
    user: { findUnique: vi.fn() },
    employerProfile: { findUnique: vi.fn() },
    job: { create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn() },
    jobCategory: { findFirst: vi.fn() },
    skill: { count: vi.fn() },
    jobSkill: { deleteMany: vi.fn(), createMany: vi.fn() },
    auditLog: { create: vi.fn() },
  };
  const prisma = { client: { $transaction: vi.fn() } };
  let repository: PrismaEmployerJobsRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.client.$transaction.mockImplementation((operation) => operation(tx));
    tx.user.findUnique.mockResolvedValue({ status: 'ACTIVE', deletedAt: null });
    tx.employerProfile.findUnique.mockResolvedValue({ id: 'employer-id', completedAt: new Date() });
    tx.job.findMany.mockResolvedValue([]);
    const module = await Test.createTestingModule({
      providers: [PrismaEmployerJobsRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();
    repository = module.get(PrismaEmployerJobsRepository);
  });

  it('requires a completed profile but not employer verification', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({ id: 'employer-id', completedAt: null });
    await expect(repository.create('user-id', draft)).rejects.toBeInstanceOf(
      JobProfileIncompleteError,
    );
    expect(tx.job.create).not.toHaveBeenCalled();

    tx.employerProfile.findUnique.mockResolvedValue({ id: 'employer-id', completedAt: new Date() });
    tx.job.create.mockResolvedValue({
      ...draft,
      id: 'job-id',
      status: 'DRAFT',
      skills: [],
      salaryMin: null,
      salaryMax: null,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await expect(repository.create('user-id', draft)).resolves.toMatchObject({ status: 'DRAFT' });
    expect(tx.job.create.mock.calls[0][0].data).not.toHaveProperty('status');
  });

  it('does not edit another employer’s job or a non-draft job', async () => {
    tx.job.findFirst.mockResolvedValue(null);
    await expect(repository.update('user-id', 'job-id', { title: 'New' })).rejects.toBeInstanceOf(
      EmployerJobNotFoundError,
    );
    expect(tx.job.findFirst.mock.calls[0][0].where).toEqual({
      id: 'job-id',
      employerId: 'employer-id',
    });
    tx.job.findFirst.mockResolvedValue({ status: 'PENDING_REVIEW' });
    await expect(repository.update('user-id', 'job-id', { title: 'New' })).rejects.toBeInstanceOf(
      EmployerJobConflictError,
    );
    expect(tx.job.update).not.toHaveBeenCalled();
  });

  it('checks salary bounds against existing values and rejects inactive references', async () => {
    tx.job.findFirst.mockResolvedValue({
      status: 'DRAFT',
      salaryMin: { toNumber: () => 100 },
      salaryMax: { toNumber: () => 200 },
    });
    await expect(repository.update('user-id', 'job-id', { salaryMin: 300 })).rejects.toBeInstanceOf(
      EmployerJobInputError,
    );
    tx.skill.count.mockResolvedValue(0);
    await expect(
      repository.update('user-id', 'job-id', { skillIds: ['skill-id'] }),
    ).rejects.toBeInstanceOf(EmployerJobInputError);
    expect(tx.jobSkill.deleteMany).not.toHaveBeenCalled();
  });

  it('updates a draft and replaces its skills in the same transaction', async () => {
    tx.job.findFirst.mockResolvedValue({ status: 'DRAFT', salaryMin: null, salaryMax: null });
    tx.skill.count.mockResolvedValue(1);
    tx.job.update.mockResolvedValue({
      ...draft,
      title: 'Updated cook',
      id: 'job-id',
      status: 'DRAFT',
      skills: [{ skillId: 'skill-id' }],
      salaryMin: null,
      salaryMax: null,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const result = await repository.update('user-id', 'job-id', {
      title: 'Updated cook',
      skillIds: ['skill-id'],
    });
    expect(result).toMatchObject({ title: 'Updated cook', skillIds: ['skill-id'] });
    expect(tx.jobSkill.deleteMany).toHaveBeenCalledWith({ where: { jobId: 'job-id' } });
    expect(tx.jobSkill.createMany).toHaveBeenCalledWith({
      data: [{ jobId: 'job-id', skillId: 'skill-id' }],
    });
  });

  it('only publishes for verified employers and never republishes removed jobs', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'employer-id',
      completedAt: new Date(),
      verificationStatus: 'NOT_SUBMITTED',
    });
    tx.job.findFirst.mockResolvedValue({ status: 'DRAFT', expiresAt: null });
    await expect(repository.transition('user-id', 'job-id', 'publish')).rejects.toBeInstanceOf(
      JobVerificationRequiredError,
    );
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'employer-id',
      completedAt: new Date(),
      verificationStatus: 'VERIFIED',
    });
    tx.job.findFirst.mockResolvedValue({ status: 'REMOVED', expiresAt: null });
    await expect(repository.transition('user-id', 'job-id', 'publish')).rejects.toBeInstanceOf(
      EmployerJobConflictError,
    );
    tx.job.findFirst.mockResolvedValue({ status: 'HIDDEN', expiresAt: null });
    await expect(repository.transition('user-id', 'job-id', 'publish')).rejects.toBeInstanceOf(
      EmployerJobConflictError,
    );
    tx.job.findFirst.mockResolvedValue({ status: 'DRAFT', expiresAt: new Date('2000-01-01') });
    await expect(repository.transition('user-id', 'job-id', 'publish')).rejects.toBeInstanceOf(
      EmployerJobInputError,
    );
    expect(tx.job.update).not.toHaveBeenCalled();
  });

  it('rejects a job transition when the employer account is suspended', async () => {
    tx.user.findUnique.mockResolvedValue({ status: 'SUSPENDED', deletedAt: null });
    await expect(repository.transition('user-id', 'job-id', 'publish')).rejects.toBeInstanceOf(
      EmployerJobAccountInactiveError,
    );
    expect(tx.job.update).not.toHaveBeenCalled();
  });

  it('publishes a verified employer draft directly and records the transition', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'employer-id',
      completedAt: new Date(),
      verificationStatus: 'VERIFIED',
    });
    tx.job.findFirst.mockResolvedValue({ status: 'DRAFT', expiresAt: null });
    tx.job.update.mockResolvedValue({
      ...draft,
      id: 'job-id',
      status: 'PUBLISHED',
      skills: [],
      salaryMin: null,
      salaryMax: null,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await expect(repository.transition('user-id', 'job-id', 'publish')).resolves.toMatchObject({
      status: 'PUBLISHED',
    });
    expect(tx.job.update.mock.calls[0][0].data).toMatchObject({
      status: 'PUBLISHED',
      publishedAt: expect.any(Date),
    });
    expect(tx.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: 'user-id',
      action: 'JOB_PUBLISH',
      metadata: { fromStatus: 'DRAFT', status: 'PUBLISHED' },
    });
  });

  it('allows employers to pause published jobs without verification', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'employer-id',
      completedAt: new Date(),
      verificationStatus: 'SUSPENDED',
    });
    tx.job.findFirst.mockResolvedValue({ status: 'PUBLISHED', expiresAt: null });
    tx.job.update.mockResolvedValue({
      ...draft,
      id: 'job-id',
      status: 'PAUSED',
      skills: [],
      salaryMin: null,
      salaryMax: null,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await expect(repository.transition('user-id', 'job-id', 'pause')).resolves.toMatchObject({
      status: 'PAUSED',
    });
  });

  it.each([
    ['close', 'PUBLISHED', 'CLOSED', 'JOB_CLOSE'],
    ['fill', 'PAUSED', 'FILLED', 'JOB_FILL'],
  ] as const)(
    'allows employers to %s an active job and records the transition',
    async (action, fromStatus, status, auditAction) => {
      tx.job.findFirst.mockResolvedValue({ status: fromStatus, expiresAt: null });
      tx.job.update.mockResolvedValue({
        ...draft,
        id: 'job-id',
        status,
        skills: [],
        salaryMin: null,
        salaryMax: null,
        expiresAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(repository.transition('user-id', 'job-id', action)).resolves.toMatchObject({
        status,
      });
      expect(tx.job.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status, closedAt: expect.any(Date) } }),
      );
      expect(tx.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            actorId: 'user-id',
            action: auditAction,
            entityType: 'JOB',
            entityId: 'job-id',
            metadata: { fromStatus, status },
          },
        }),
      );
    },
  );

  it('allows an owner to close but not fill a pending-review job', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'employer-id',
      completedAt: new Date(),
      verificationStatus: 'NOT_SUBMITTED',
    });
    tx.job.findFirst.mockResolvedValue({ status: 'PENDING_REVIEW', expiresAt: null });
    tx.job.update.mockResolvedValue({
      ...draft,
      id: 'job-id',
      status: 'CLOSED',
      skills: [],
      salaryMin: null,
      salaryMax: null,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(repository.transition('user-id', 'job-id', 'close')).resolves.toMatchObject({
      status: 'CLOSED',
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'JOB_CLOSE',
          metadata: { fromStatus: 'PENDING_REVIEW', status: 'CLOSED' },
        }),
      }),
    );

    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'employer-id',
      completedAt: new Date(),
      verificationStatus: 'VERIFIED',
    });
    await expect(repository.transition('user-id', 'job-id', 'fill')).rejects.toBeInstanceOf(
      EmployerJobConflictError,
    );
  });

  it('expires overdue published and paused jobs when employer lifecycle data is accessed', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'employer-id',
      completedAt: new Date(),
      verificationStatus: 'VERIFIED',
    });
    tx.job.findMany.mockResolvedValue([{ id: 'job-id', status: 'PAUSED' }]);
    tx.job.findFirst.mockResolvedValue({ status: 'EXPIRED', expiresAt: new Date('2000-01-01') });
    tx.job.update.mockResolvedValue({
      ...draft,
      id: 'job-id',
      status: 'CLOSED',
      skills: [],
      salaryMin: null,
      salaryMax: null,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await repository.transition('user-id', 'job-id', 'close');

    expect(tx.job.update).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ where: { id: 'job-id' }, data: { status: 'EXPIRED' } }),
    );
    expect(tx.auditLog.create).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'JOB_EXPIRE',
          entityId: 'job-id',
          metadata: { fromStatus: 'PAUSED', status: 'EXPIRED' },
        }),
      }),
    );
  });

  it('allows an expired job to be republished only with a future expiry date', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'employer-id',
      completedAt: new Date(),
      verificationStatus: 'VERIFIED',
    });
    tx.job.findFirst.mockResolvedValue({ status: 'EXPIRED', expiresAt: new Date('2000-01-01') });
    await expect(repository.transition('user-id', 'job-id', 'publish')).rejects.toBeInstanceOf(
      EmployerJobInputError,
    );

    tx.job.findFirst.mockResolvedValue({
      status: 'EXPIRED',
      expiresAt: new Date(Date.now() + 60_000),
    });
    tx.job.update.mockResolvedValue({
      ...draft,
      id: 'job-id',
      status: 'PUBLISHED',
      skills: [],
      salaryMin: null,
      salaryMax: null,
      expiresAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await expect(repository.transition('user-id', 'job-id', 'publish')).resolves.toMatchObject({
      status: 'PUBLISHED',
    });
  });

  it('rejects close and fill transitions from draft jobs', async () => {
    tx.job.findFirst.mockResolvedValue({ status: 'DRAFT', expiresAt: null });
    await expect(repository.transition('user-id', 'job-id', 'close')).rejects.toBeInstanceOf(
      EmployerJobConflictError,
    );
    await expect(repository.transition('user-id', 'job-id', 'fill')).rejects.toBeInstanceOf(
      EmployerJobConflictError,
    );
    expect(tx.job.update).not.toHaveBeenCalled();
  });
});
