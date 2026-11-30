import { Module } from '@nestjs/common';
import { DatabaseModule } from '@/infrastructure/database/database.module.js';
import { AuthModule } from '@/modules/auth/auth.module.js';
import { ReportAuthGuard } from '@/modules/reports/report-auth.guard.js';
import { ReportSubmissionController } from '@/modules/reports/report-submission.controller.js';
import { PrismaReportSubmissionRepository } from '@/modules/reports/repositories/prisma-report-submission.repository.js';
import { ReportSubmissionRepository } from '@/modules/reports/repositories/report-submission.repository.js';
import { ReportSubmissionService } from '@/modules/reports/services/report-submission.service.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [ReportSubmissionController],
  providers: [
    ReportAuthGuard,
    ReportSubmissionService,
    { provide: ReportSubmissionRepository, useClass: PrismaReportSubmissionRepository },
  ],
})
export class ReportsModule {}
