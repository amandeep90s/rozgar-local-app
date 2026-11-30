import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  adminReportQuerySchema,
  adminReportUpdateSchema,
  adminReportListResponseSchema,
  adminReportDetailResponseSchema,
  adminReportUpdateResponseSchema,
  type AdminReportQuery,
  type AdminReportUpdate,
} from '@repo/contracts';
import { getAdminActionContext, type AdminRequest } from '@/modules/admin/admin-context.js';
import { AdminAuthGuard } from '@/modules/admin/guards/admin-auth.guard.js';
import { ReportReviewAdminService } from '@/modules/admin/services/report-review-admin.service.js';
import {
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from '@/openapi/schema-decorators.js';

@Controller('admin/reports')
@ApiTags('Admin reports')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(AdminAuthGuard)
export class ReportReviewAdminController {
  constructor(private readonly reports: ReportReviewAdminService) {}

  @Get()
  @ApiZodResponse(adminReportListResponseSchema)
  @Header('Cache-Control', 'no-store')
  list(@ApiValidatedQuery(adminReportQuerySchema) query: AdminReportQuery) {
    return this.reports.list(query);
  }

  @Get(':id')
  @ApiZodResponse(adminReportDetailResponseSchema)
  @Header('Cache-Control', 'no-store')
  findById(@Param('id', new ParseUUIDPipe({ version: 'all' })) id: string) {
    return this.reports.findById(id);
  }

  @Patch(':id')
  @ApiZodResponse(adminReportUpdateResponseSchema)
  @Header('Cache-Control', 'no-store')
  update(
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @ApiValidatedBody(adminReportUpdateSchema) body: AdminReportUpdate,
    @Req() request: AdminRequest,
  ) {
    return this.reports.update(id, body, getAdminActionContext(request));
  }
}
