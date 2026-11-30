import {
  Controller,
  Get,
  Header,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  adminAuditLogQuerySchema,
  adminAuditLogListResponseSchema,
  type AdminAuditLogQuery,
} from '@repo/contracts';
import { AdminAuthGuard } from '@/modules/admin/guards/admin-auth.guard.js';
import { AuditLogAdminService } from '@/modules/admin/services/audit-log-admin.service.js';
import { ApiValidatedQuery, ApiZodResponse } from '@/openapi/schema-decorators.js';

@Controller('admin/audit-logs')
@ApiTags('Admin audit logs')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(AdminAuthGuard)
export class AuditLogAdminController {
  constructor(private readonly auditLogs: AuditLogAdminService) {}

  @Get()
  @ApiZodResponse(adminAuditLogListResponseSchema)
  @Header('Cache-Control', 'no-store')
  list(@ApiValidatedQuery(adminAuditLogQuerySchema) query: AdminAuditLogQuery) {
    return this.auditLogs.list(query);
  }
}
