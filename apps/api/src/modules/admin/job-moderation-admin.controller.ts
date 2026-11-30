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
  adminJobModerationDecisionSchema,
  adminJobModerationQuerySchema,
  adminJobListResponseSchema,
  adminJobDetailResponseSchema,
  adminJobModerationDecisionResponseSchema,
  type AdminJobModerationDecision,
  type AdminJobModerationQuery,
} from '@repo/contracts';
import { getAdminActionContext, type AdminRequest } from '@/modules/admin/admin-context.js';
import { AdminAuthGuard } from '@/modules/admin/guards/admin-auth.guard.js';
import { JobModerationAdminService } from '@/modules/admin/services/job-moderation-admin.service.js';
import {
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from '@/openapi/schema-decorators.js';

@Controller('admin/jobs')
@ApiTags('Admin job moderation')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(AdminAuthGuard)
export class JobModerationAdminController {
  constructor(private readonly jobs: JobModerationAdminService) {}

  @Get()
  @ApiZodResponse(adminJobListResponseSchema)
  @Header('Cache-Control', 'no-store')
  list(@ApiValidatedQuery(adminJobModerationQuerySchema) query: AdminJobModerationQuery) {
    return this.jobs.list(query);
  }

  @Get(':id')
  @ApiZodResponse(adminJobDetailResponseSchema)
  @Header('Cache-Control', 'no-store')
  findById(@Param('id', new ParseUUIDPipe({ version: 'all' })) id: string) {
    return this.jobs.findById(id);
  }

  @Patch(':id/moderation')
  @ApiZodResponse(adminJobModerationDecisionResponseSchema)
  @Header('Cache-Control', 'no-store')
  moderate(
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @ApiValidatedBody(adminJobModerationDecisionSchema) body: AdminJobModerationDecision,
    @Req() request: AdminRequest,
  ) {
    return this.jobs.moderate(id, body, getAdminActionContext(request));
  }
}
