import type { CreateReport, ReportSubmissionResponse } from '@repo/contracts';

export abstract class ReportSubmissionRepository {
  abstract create(reporterId: string, input: CreateReport): Promise<ReportSubmissionResponse>;
}
