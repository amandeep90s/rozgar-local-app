import { Injectable } from '@nestjs/common';
import type { AdminDashboardResponse } from '@repo/contracts';
import { PrismaAdminDashboardRepository } from '@/modules/admin/repositories/prisma-admin-dashboard.repository.js';

@Injectable()
export class AdminDashboardService {
  constructor(private readonly dashboard: PrismaAdminDashboardRepository) {}

  getOverview(): Promise<AdminDashboardResponse> {
    return this.dashboard.getOverview();
  }
}
