import { Injectable } from '@nestjs/common';
import type { CreateReport } from '@repo/contracts';
import { PrismaReportSubmissionRepository } from '@/modules/reports/repositories/prisma-report-submission.repository.js';

@Injectable()
export class ReportSubmissionService {
  constructor(private readonly reports: PrismaReportSubmissionRepository) {}

  create(reporterId: string, input: CreateReport) {
    return this.reports.create(reporterId, input);
  }
}
