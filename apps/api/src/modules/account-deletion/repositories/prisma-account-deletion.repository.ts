import { Injectable } from '@nestjs/common';
import { accountDeletionBlockersSchema } from '@repo/contracts';
import type { AccountDeletionBlockers } from '@repo/contracts';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { AccountDeletionRepository } from '@/modules/account-deletion/repositories/account-deletion.repository.js';

@Injectable()
export class PrismaAccountDeletionRepository implements AccountDeletionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getBlockers(userId: string): Promise<AccountDeletionBlockers> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const [
          openJobs,
          withdrawableApplications,
          applicationsRequiringSupport,
          jobs,
          applications,
        ] = await Promise.all([
          tx.job.count({
            where: {
              employer: { is: { userId } },
              status: { in: ['PUBLISHED', 'PAUSED', 'PENDING_REVIEW'] },
            },
          }),
          tx.jobApplication.count({
            where: {
              seeker: { is: { userId } },
              status: { in: ['APPLIED', 'REVIEWING'] },
            },
          }),
          tx.jobApplication.count({
            where: {
              seeker: { is: { userId } },
              status: { in: ['SHORTLISTED', 'CONTACTED'] },
            },
          }),
          tx.job.findMany({
            where: {
              employer: { is: { userId } },
              status: { in: ['PUBLISHED', 'PAUSED', 'PENDING_REVIEW'] },
            },
            select: { id: true, title: true, status: true },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            take: 5,
          }),
          tx.jobApplication.findMany({
            where: {
              seeker: { is: { userId } },
              status: { in: ['APPLIED', 'REVIEWING', 'SHORTLISTED', 'CONTACTED'] },
            },
            select: { id: true, status: true, job: { select: { title: true } } },
            orderBy: [{ appliedAt: 'desc' }, { id: 'desc' }],
            take: 5,
          }),
        ]);
        return accountDeletionBlockersSchema.parse({
          openJobs,
          withdrawableApplications,
          applicationsRequiringSupport,
          jobExamples: jobs,
          applicationExamples: applications.map(({ id, status, job }) => ({
            id,
            title: job.title,
            status,
          })),
        });
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
}
