import { Injectable } from '@nestjs/common';
import type {
  EmployerJobCreate,
  EmployerJobListResponse,
  EmployerJobResponse,
  EmployerJobsQuery,
  EmployerJobUpdate,
} from '@repo/contracts';
import type { Prisma } from '@repo/db/generated';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import {
  EmployerJobConflictError,
  EmployerJobAccountInactiveError,
  EmployerJobInputError,
  EmployerJobNotFoundError,
  JobProfileIncompleteError,
  JobVerificationRequiredError,
} from '@/modules/employers/employer-jobs-errors.js';
import { EmployerJobsRepository } from './employer-jobs.repository.js';

const jobSelect = {
  id: true,
  title: true,
  description: true,
  employmentType: true,
  categoryId: true,
  responsibilities: true,
  workMode: true,
  experienceLevel: true,
  salaryMin: true,
  salaryMax: true,
  salaryPeriod: true,
  isSalaryNegotiable: true,
  openings: true,
  addressLine: true,
  localityName: true,
  cityName: true,
  districtName: true,
  stateName: true,
  postalCode: true,
  workingHours: true,
  shiftDetails: true,
  isUrgent: true,
  expiresAt: true,
  status: true,
  moderationNote: true,
  createdAt: true,
  updatedAt: true,
  skills: { select: { skillId: true }, orderBy: { skillId: 'asc' } },
} satisfies Prisma.JobSelect;

type JobRecord = Prisma.JobGetPayload<{ select: typeof jobSelect }>;

function toResponse(job: JobRecord): EmployerJobResponse {
  const { skills, salaryMin, salaryMax, expiresAt, createdAt, updatedAt, ...rest } = job;
  return {
    ...rest,
    skillIds: skills.map((skill) => skill.skillId),
    salaryMin: salaryMin?.toString() ?? null,
    salaryMax: salaryMax?.toString() ?? null,
    expiresAt: expiresAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}

async function requireProfile(db: Prisma.TransactionClient, userId: string): Promise<string> {
  const profile = await db.employerProfile.findUnique({
    where: { userId },
    select: { id: true, completedAt: true },
  });
  if (!profile?.completedAt) throw new JobProfileIncompleteError();
  return profile.id;
}

async function expireJobs(db: Prisma.TransactionClient, employerId: string, now: Date) {
  const where = {
    employerId,
    status: { in: ['PUBLISHED', 'PAUSED'] },
    expiresAt: { lte: now },
  } satisfies Prisma.JobWhereInput;
  await db.$queryRaw`
    SELECT "id" FROM "jobs"
    WHERE "employerId" = ${employerId}::uuid
      AND "status" IN ('PUBLISHED', 'PAUSED')
      AND "expiresAt" <= ${now}
    FOR UPDATE
  `;
  const expired = await db.job.findMany({ where, select: { id: true, status: true } });
  for (const job of expired) {
    await db.job.update({ where: { id: job.id }, data: { status: 'EXPIRED' } });
    await db.auditLog.create({
      data: {
        action: 'JOB_EXPIRE',
        entityType: 'JOB',
        entityId: job.id,
        metadata: { fromStatus: job.status, status: 'EXPIRED' },
      },
    });
  }
}

async function validateReferences(
  db: Prisma.TransactionClient,
  input: EmployerJobUpdate,
  current?: JobRecord,
) {
  const min = input.salaryMin === undefined ? current?.salaryMin?.toNumber() : input.salaryMin;
  const max = input.salaryMax === undefined ? current?.salaryMax?.toNumber() : input.salaryMax;
  if (min != null && max != null && min > max) {
    throw new EmployerJobInputError('Minimum salary cannot exceed maximum salary');
  }
  if (input.categoryId) {
    const category = await db.jobCategory.findFirst({
      where: { id: input.categoryId, isActive: true },
      select: { id: true },
    });
    if (!category) throw new EmployerJobInputError('Category is not available');
  }
  if (input.skillIds?.length) {
    const count = await db.skill.count({ where: { id: { in: input.skillIds }, isActive: true } });
    if (count !== input.skillIds.length)
      throw new EmployerJobInputError('One or more skills are not available');
  }
}

function jobData(input: EmployerJobUpdate) {
  const { skillIds: _skillIds, expiresAt, ...fields } = input;
  return {
    ...fields,
    ...(expiresAt !== undefined ? { expiresAt: expiresAt ? new Date(expiresAt) : null } : {}),
  };
}

@Injectable()
export class PrismaEmployerJobsRepository implements EmployerJobsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, input: EmployerJobCreate): Promise<EmployerJobResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      const employerId = await requireProfile(tx, userId);
      await validateReferences(tx, input);
      const { title, description, employmentType } = input;
      const job = await tx.job.create({
        data: {
          ...jobData(input),
          title,
          description,
          employmentType,
          employerId,
          skills: { create: input.skillIds?.map((skillId) => ({ skillId })) ?? [] },
        },
        select: jobSelect,
      });
      return toResponse(job);
    });
  }

  async list(userId: string, query: EmployerJobsQuery): Promise<EmployerJobListResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      const employerId = await requireProfile(tx, userId);
      await expireJobs(tx, employerId, new Date());
      const where = { employerId };
      const [jobs, total] = await Promise.all([
        tx.job.findMany({
          where,
          select: jobSelect,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.pageSize,
          take: query.pageSize,
        }),
        tx.job.count({ where }),
      ]);
      return {
        items: jobs.map(toResponse),
        pageInfo: { ...query, total, hasNextPage: query.page * query.pageSize < total },
      };
    });
  }

  async findById(userId: string, id: string): Promise<EmployerJobResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      const employerId = await requireProfile(tx, userId);
      await expireJobs(tx, employerId, new Date());
      const job = await tx.job.findFirst({
        where: { id, employerId },
        select: jobSelect,
      });
      if (!job) throw new EmployerJobNotFoundError();
      return toResponse(job);
    });
  }

  async update(userId: string, id: string, input: EmployerJobUpdate): Promise<EmployerJobResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      const employerId = await requireProfile(tx, userId);
      await tx.$queryRaw`SELECT "id" FROM "jobs" WHERE "id" = ${id}::uuid AND "employerId" = ${employerId}::uuid FOR UPDATE`;
      const current = await tx.job.findFirst({ where: { id, employerId }, select: jobSelect });
      if (!current) throw new EmployerJobNotFoundError();
      if (!['DRAFT', 'PAUSED', 'EXPIRED'].includes(current.status))
        throw new EmployerJobConflictError();
      await validateReferences(tx, input, current);
      if (input.skillIds !== undefined) {
        await tx.jobSkill.deleteMany({ where: { jobId: id } });
        if (input.skillIds.length) {
          await tx.jobSkill.createMany({
            data: input.skillIds.map((skillId) => ({ jobId: id, skillId })),
          });
        }
      }
      const job = await tx.job.update({ where: { id }, data: jobData(input), select: jobSelect });
      return toResponse(job);
    });
  }

  async transition(
    userId: string,
    id: string,
    action: 'publish' | 'pause' | 'close' | 'fill',
  ): Promise<EmployerJobResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`;
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { status: true, deletedAt: true },
      });
      if (!user || user.status !== 'ACTIVE' || user.deletedAt) {
        throw new EmployerJobAccountInactiveError();
      }
      await tx.$queryRaw`SELECT "id" FROM "employer_profiles" WHERE "userId" = ${userId}::uuid FOR UPDATE`;
      const profile = await tx.employerProfile.findUnique({
        where: { userId },
        select: { id: true, completedAt: true, verificationStatus: true },
      });
      if (!profile?.completedAt) throw new JobProfileIncompleteError();
      const now = new Date();
      await expireJobs(tx, profile.id, now);
      await tx.$queryRaw`SELECT "id" FROM "jobs" WHERE "id" = ${id}::uuid AND "employerId" = ${profile.id}::uuid FOR UPDATE`;
      const current = await tx.job.findFirst({
        where: { id, employerId: profile.id },
        select: jobSelect,
      });
      if (!current) throw new EmployerJobNotFoundError();
      if (action === 'publish' && profile.verificationStatus !== 'VERIFIED') {
        throw new JobVerificationRequiredError();
      }
      const allowed =
        action === 'publish'
          ? ['DRAFT', 'PAUSED', 'EXPIRED'].includes(current.status)
          : action === 'pause'
            ? current.status === 'PUBLISHED'
            : action === 'close'
              ? ['PUBLISHED', 'PAUSED', 'PENDING_REVIEW', 'EXPIRED'].includes(current.status)
              : ['PUBLISHED', 'PAUSED', 'EXPIRED'].includes(current.status);
      if (!allowed) {
        throw new EmployerJobConflictError();
      }
      if (action === 'publish' && current.expiresAt && current.expiresAt <= now) {
        throw new EmployerJobInputError('Job expiry must be in the future');
      }
      const status =
        action === 'publish'
          ? 'PUBLISHED'
          : action === 'pause'
            ? 'PAUSED'
            : action === 'close'
              ? 'CLOSED'
              : 'FILLED';
      const job = await tx.job.update({
        where: { id },
        data: {
          status,
          ...(action === 'publish' && current.status !== 'PAUSED' ? { publishedAt: now } : {}),
          ...(action === 'close' || action === 'fill' ? { closedAt: now } : {}),
        },
        select: jobSelect,
      });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: `JOB_${action.toUpperCase()}`,
          entityType: 'JOB',
          entityId: id,
          metadata: { fromStatus: current.status, status },
        },
      });
      return toResponse(job);
    });
  }
}
