import { Injectable } from '@nestjs/common';
import type { CreateReport } from '@repo/contracts';
import { ReportSubmissionRepository } from '@/modules/reports/repositories/report-submission.repository.js';

@Injectable()
export class ReportSubmissionService {
  constructor(private readonly reports: ReportSubmissionRepository) {}

  create(reporterId: string, input: CreateReport) {
    return this.reports.create(reporterId, input);
  }
}
