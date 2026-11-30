import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateReport, ReportSubmissionResponse } from '@repo/contracts';
import type { Prisma } from '@repo/db/generated';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { ReportSubmissionRepository } from './report-submission.repository.js';

@Injectable()
export class PrismaReportSubmissionRepository implements ReportSubmissionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(reporterId: string, input: CreateReport): Promise<ReportSubmissionResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      const { target } = input;
      let targetJobId: string | null = null;
      let targetEmployerId: string | null = null;
      let targetUserId: string | null = null;

      if (target.type === 'JOB') {
        const job = await tx.job.findFirst({
          where: {
            id: target.id,
            status: 'PUBLISHED',
            employer: { is: { verificationStatus: 'VERIFIED' } },
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
          select: { id: true, employer: { select: { userId: true } } },
        });
        if (!job) throw new NotFoundException('Report target not found');
        if (job.employer.userId === reporterId) {
          throw new BadRequestException('You cannot report your own job');
        }
        targetJobId = job.id;
      } else if (target.type === 'EMPLOYER') {
        const employer = await tx.employerProfile.findFirst({
          where: { id: target.id, verificationStatus: 'VERIFIED' },
          select: { id: true, userId: true },
        });
        if (!employer) throw new NotFoundException('Report target not found');
        if (employer.userId === reporterId) {
          throw new BadRequestException('You cannot report your own account');
        }
        targetEmployerId = employer.id;
      } else {
        const user = await tx.user.findUnique({
          where: { id: target.id },
          select: { id: true, status: true },
        });
        if (!user || user.status === 'DELETED') {
          throw new NotFoundException('Report target not found');
        }
        if (user.id === reporterId) {
          throw new BadRequestException('You cannot report your own account');
        }
        targetUserId = user.id;
      }

      const report = await tx.report.create({
        data: {
          reporterId,
          targetJobId,
          targetEmployerId,
          targetUserId,
          reason: input.reason,
          description: input.description || null,
        },
        select: { id: true, status: true, createdAt: true },
      });
      await tx.auditLog.create({
        data: {
          actorId: reporterId,
          action: 'REPORT_SUBMITTED',
          entityType: 'REPORT',
          entityId: report.id,
          metadata: { targetType: target.type, targetId: target.id, reason: input.reason },
        },
      });

      return {
        id: report.id,
        status: 'OPEN',
        createdAt: report.createdAt.toISOString(),
      };
    });
  }
}
