import {
  Controller,
  Header,
  Post,
  Req,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  createReportSchema,
  reportSubmissionResponseSchema,
  type CreateReport,
} from '@repo/contracts';
import type { ReportRequest } from '@/modules/reports/report-context.js';
import { ReportAuthGuard } from '@/modules/reports/report-auth.guard.js';
import { ReportSubmissionService } from '@/modules/reports/services/report-submission.service.js';
import { ApiValidatedBody, ApiZodResponse } from '@/openapi/schema-decorators.js';

@Controller('reports')
@ApiTags('Reports')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(ReportAuthGuard)
export class ReportSubmissionController {
  constructor(private readonly reports: ReportSubmissionService) {}

  @Post()
  @ApiZodResponse(reportSubmissionResponseSchema, 201)
  @Header('Cache-Control', 'no-store')
  create(@Req() request: ReportRequest, @ApiValidatedBody(createReportSchema) input: CreateReport) {
    return this.reports.create(request.user.id, input);
  }
}
