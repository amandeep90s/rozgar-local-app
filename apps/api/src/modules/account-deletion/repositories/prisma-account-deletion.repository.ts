import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { AccountDeletionRequestStatus, AccountDeletionResponse } from '@repo/contracts';
import type { Prisma } from '@repo/db/generated';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { AccountDeletionRepository } from '@/modules/account-deletion/repositories/account-deletion.repository.js';

const requestSelect = {
  id: true,
  status: true,
  requestedAt: true,
  confirmedAt: true,
  processingStartedAt: true,
  completedAt: true,
  cancelledAt: true,
} satisfies Prisma.AccountDeletionRequestSelect;

type AccountDeletionRecord = {
  id: string;
  status: AccountDeletionRequestStatus;
  requestedAt: Date;
  confirmedAt: Date | null;
  processingStartedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
};

const activeStatuses: AccountDeletionRequestStatus[] = ['REQUESTED', 'CONFIRMED', 'PROCESSING'];
const cancellableStatuses: AccountDeletionRequestStatus[] = ['REQUESTED', 'CONFIRMED'];

function toResponse(request: AccountDeletionRecord | null): AccountDeletionResponse {
  if (!request) return { request: null };
  return {
    request: {
      id: request.id,
      status: request.status,
      requestedAt: request.requestedAt.toISOString(),
      confirmedAt: request.confirmedAt?.toISOString() ?? null,
      processingStartedAt: request.processingStartedAt?.toISOString() ?? null,
      completedAt: request.completedAt?.toISOString() ?? null,
      cancelledAt: request.cancelledAt?.toISOString() ?? null,
    },
  };
}

@Injectable()
export class PrismaAccountDeletionRepository implements AccountDeletionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getLatest(userId: string): Promise<AccountDeletionResponse> {
    const request = await this.prisma.client.accountDeletionRequest.findFirst({
      where: { userId },
      orderBy: [{ requestedAt: 'desc' }, { id: 'desc' }],
      select: requestSelect,
    });
    return toResponse(request);
  }

  async request(userId: string): Promise<AccountDeletionResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      await this.lockActiveUser(tx, userId);
      const active = await tx.accountDeletionRequest.findFirst({
        where: { userId, status: { in: activeStatuses } },
        orderBy: [{ requestedAt: 'desc' }, { id: 'desc' }],
        select: requestSelect,
      });
      if (active) return toResponse(active);

      const request = await tx.accountDeletionRequest.create({
        data: { userId },
        select: requestSelect,
      });
      await this.recordAudit(tx, userId, request.id, 'ACCOUNT_DELETION_REQUESTED', 'REQUESTED');
      return toResponse(request);
    });
  }

  async confirm(userId: string): Promise<AccountDeletionResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      await this.lockActiveUser(tx, userId);
      const request = await tx.accountDeletionRequest.findFirst({
        where: { userId, status: { in: ['REQUESTED', 'CONFIRMED'] } },
        orderBy: [{ requestedAt: 'desc' }, { id: 'desc' }],
        select: requestSelect,
      });
      if (!request) throw new ConflictException('There is no request waiting for confirmation');
      if (request.status === 'CONFIRMED') return toResponse(request);

      const confirmedAt = new Date();
      const updated = await tx.accountDeletionRequest.updateMany({
        where: { id: request.id, userId, status: 'REQUESTED' },
        data: { status: 'CONFIRMED', confirmedAt },
      });
      if (updated.count !== 1) {
        throw new ConflictException('The deletion request changed before it could be confirmed');
      }

      const confirmed = await tx.accountDeletionRequest.findUnique({
        where: { id: request.id },
        select: requestSelect,
      });
      if (!confirmed) throw new NotFoundException('Account deletion request not found');
      await this.recordAudit(
        tx,
        userId,
        request.id,
        'ACCOUNT_DELETION_REQUEST_CONFIRMED',
        'CONFIRMED',
      );
      return toResponse(confirmed);
    });
  }

  async cancel(userId: string): Promise<AccountDeletionResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      await this.lockActiveUser(tx, userId);
      const request = await tx.accountDeletionRequest.findFirst({
        where: { userId, status: { in: cancellableStatuses } },
        orderBy: [{ requestedAt: 'desc' }, { id: 'desc' }],
        select: requestSelect,
      });
      if (!request) {
        const latest = await tx.accountDeletionRequest.findFirst({
          where: { userId },
          orderBy: [{ requestedAt: 'desc' }, { id: 'desc' }],
          select: requestSelect,
        });
        if (latest?.status === 'CANCELLED') return toResponse(latest);
        if (latest?.status === 'PROCESSING') {
          throw new ConflictException('The deletion request can no longer be cancelled');
        }
        throw new NotFoundException('No cancellable account deletion request was found');
      }

      const cancelledAt = new Date();
      const updated = await tx.accountDeletionRequest.updateMany({
        where: {
          id: request.id,
          userId,
          status: { in: cancellableStatuses },
          processingStartedAt: null,
        },
        data: { status: 'CANCELLED', cancelledAt },
      });
      if (updated.count !== 1) {
        throw new ConflictException('The deletion request can no longer be cancelled');
      }

      const cancelled = await tx.accountDeletionRequest.findUnique({
        where: { id: request.id },
        select: requestSelect,
      });
      if (!cancelled) throw new NotFoundException('Account deletion request not found');
      await this.recordAudit(
        tx,
        userId,
        request.id,
        'ACCOUNT_DELETION_REQUEST_CANCELLED',
        'CANCELLED',
      );
      return toResponse(cancelled);
    });
  }

  private async lockActiveUser(tx: Prisma.TransactionClient, userId: string) {
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`;
    const user = await tx.user.findFirst({
      where: { id: userId, status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });
    if (!user) throw new UnauthorizedException('Account is unavailable');
  }

  private recordAudit(
    tx: Prisma.TransactionClient,
    userId: string,
    requestId: string,
    action: string,
    status: AccountDeletionRequestStatus,
  ) {
    return tx.auditLog.create({
      data: {
        actorId: userId,
        action,
        entityType: 'ACCOUNT_DELETION_REQUEST',
        entityId: requestId,
        metadata: { status },
      },
    });
  }
}
