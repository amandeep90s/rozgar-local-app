import { Injectable } from '@nestjs/common';
import type { AdminAuditLogQuery } from '@repo/contracts';
import { PrismaAuditLogRepository } from '@/modules/admin/repositories/prisma-audit-log.repository.js';

@Injectable()
export class AuditLogAdminService {
  constructor(private readonly auditLogs: PrismaAuditLogRepository) {}

  list(query: AdminAuditLogQuery) {
    return this.auditLogs.list(query);
  }
}
