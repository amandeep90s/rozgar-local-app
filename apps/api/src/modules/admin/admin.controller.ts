import { Controller, Get, Header, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AdminDashboardResponse } from '@repo/contracts';
import { adminDashboardResponseSchema } from '@repo/contracts';
import { AdminAuthGuard } from '@/modules/admin/guards/admin-auth.guard.js';
import { AdminDashboardService } from '@/modules/admin/services/admin-dashboard.service.js';
import { ApiZodResponse } from '@/openapi/schema-decorators.js';

@Controller('admin/dashboard')
@ApiTags('Admin dashboard')
@ApiBearerAuth('access-token')
@UseGuards(AdminAuthGuard)
export class AdminController {
  constructor(private readonly dashboard: AdminDashboardService) {}

  @Get()
  @ApiZodResponse(adminDashboardResponseSchema)
  @Header('Cache-Control', 'no-store')
  getOverview(): Promise<AdminDashboardResponse> {
    return this.dashboard.getOverview();
  }
}
