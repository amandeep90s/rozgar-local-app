import { Injectable } from '@nestjs/common';
import type {
  AdminUserListResponse,
  AdminUserQuery,
  AdminUserSuspensionDecision,
  AdminUserSuspensionResponse,
} from '@repo/contracts';
import type { Prisma } from '@repo/db/generated';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import type { AdminActionContext } from '@/modules/admin/admin-context.js';
import { AdminRecordNotFoundError, AdminStateConflictError } from '@/modules/admin/admin-errors.js';

@Injectable()
export class PrismaUserSuspensionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: AdminUserQuery): Promise<Omit<AdminUserListResponse, 'suspensionEnabled'>> {
    const where: Prisma.UserWhereInput = {
      primaryRole: { in: ['JOB_SEEKER', 'EMPLOYER'] },
      deletedAt: null,
      status: query.status ?? { in: ['ACTIVE', 'SUSPENDED'] },
    };
    const [users, total] = await Promise.all([
      this.prisma.client.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          primaryRole: true,
          status: true,
          createdAt: true,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.client.user.count({ where }),
    ]);
    return {
      items: users.map((user) => {
        const primaryRole = user.primaryRole;
        const status = user.status;
        if (
          (primaryRole !== 'JOB_SEEKER' && primaryRole !== 'EMPLOYER') ||
          (status !== 'ACTIVE' && status !== 'SUSPENDED')
        ) {
          throw new AdminStateConflictError();
        }
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          primaryRole,
          status,
          createdAt: user.createdAt.toISOString(),
        };
      }),
      pageInfo: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        hasNextPage: query.page * query.pageSize < total,
      },
    };
  }

  async changeStatus(
    id: string,
    input: AdminUserSuspensionDecision,
    context: AdminActionContext,
  ): Promise<AdminUserSuspensionResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${id}::uuid FOR UPDATE`;
      const user = await tx.user.findUnique({
        where: { id },
        select: { primaryRole: true, status: true, deletedAt: true },
      });
      if (!user) throw new AdminRecordNotFoundError();

      const expectedStatus = input.decision === 'SUSPEND' ? 'ACTIVE' : 'SUSPENDED';
      if (user.deletedAt || user.primaryRole === 'ADMIN' || user.status !== expectedStatus) {
        throw new AdminStateConflictError();
      }

      const now = new Date();
      const status = input.decision === 'SUSPEND' ? 'SUSPENDED' : 'ACTIVE';
      await tx.user.update({ where: { id }, data: { status } });
      if (input.decision === 'SUSPEND') {
        await tx.authSession.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: now },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: context.actorId,
          action: `USER_${input.decision}`,
          entityType: 'USER',
          entityId: id,
          metadata: { fromStatus: user.status, status, reason: input.reason },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
      });
      return { id, status };
    });
  }
}
