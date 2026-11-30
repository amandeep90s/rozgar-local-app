import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { accountDeletionResponseSchema } from '@repo/contracts';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { PrismaAccountDeletionRepository } from '@/modules/account-deletion/repositories/prisma-account-deletion.repository.js';

const userId = '01900000-0000-7000-8000-000000000001';
const requestId = '01900000-0000-7000-8000-000000000002';
const requestedAt = new Date('2026-11-30T00:00:00.000Z');

function deletionRequest(
  status: 'REQUESTED' | 'CONFIRMED' | 'PROCESSING' | 'COMPLETED' | 'CANCELLED' | 'FAILED',
  overrides: Record<string, unknown> = {},
) {
  return {
    id: requestId,
    status,
    requestedAt,
    confirmedAt: status === 'CONFIRMED' ? requestedAt : null,
    processingStartedAt: status === 'PROCESSING' ? requestedAt : null,
    completedAt: status === 'COMPLETED' ? requestedAt : null,
    cancelledAt: status === 'CANCELLED' ? requestedAt : null,
    ...overrides,
  };
}

describe('PrismaAccountDeletionRepository', () => {
  const tx = {
    $queryRaw: vi.fn(),
    user: { findFirst: vi.fn(), update: vi.fn() },
    accountDeletionRequest: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    auditLog: { create: vi.fn() },
  };
  const client = { $transaction: vi.fn() };
  const prisma = { client };
  let repository: PrismaAccountDeletionRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    client.$transaction.mockImplementation((operation) => operation(tx));
    tx.user.findFirst.mockResolvedValue({ id: userId });
    tx.accountDeletionRequest.findFirst.mockResolvedValue(null);
    tx.accountDeletionRequest.findUnique.mockResolvedValue(deletionRequest('CONFIRMED'));
    tx.accountDeletionRequest.create.mockResolvedValue(deletionRequest('REQUESTED'));
    tx.accountDeletionRequest.updateMany.mockResolvedValue({ count: 1 });
    const module = await Test.createTestingModule({
      providers: [PrismaAccountDeletionRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();
    repository = module.get(PrismaAccountDeletionRepository);
  });

  it('creates an explicit request without changing account access', async () => {
    const result = await repository.request(userId);

    expect(accountDeletionResponseSchema.safeParse(result).success).toBe(true);
    expect(result.request).toMatchObject({
      id: requestId,
      status: 'REQUESTED',
      confirmedAt: null,
    });
    expect(tx.accountDeletionRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { userId }, select: expect.any(Object) }),
    );
    expect(tx.user.findFirst).toHaveBeenCalledWith({
      where: { id: userId, status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: userId,
          action: 'ACCOUNT_DELETION_REQUESTED',
          entityId: requestId,
        }),
      }),
    );
  });

  it('returns an existing active request instead of creating duplicates', async () => {
    tx.accountDeletionRequest.findFirst.mockResolvedValue(deletionRequest('CONFIRMED'));

    await expect(repository.request(userId)).resolves.toMatchObject({
      request: { id: requestId, status: 'CONFIRMED' },
    });
    expect(tx.accountDeletionRequest.create).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('confirms only a request awaiting confirmation', async () => {
    tx.accountDeletionRequest.findFirst.mockResolvedValue(deletionRequest('REQUESTED'));
    tx.accountDeletionRequest.findUnique.mockResolvedValue(deletionRequest('CONFIRMED'));

    await expect(repository.confirm(userId)).resolves.toMatchObject({
      request: { id: requestId, status: 'CONFIRMED', confirmedAt: requestedAt.toISOString() },
    });
    expect(tx.accountDeletionRequest.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: requestId, userId, status: 'REQUESTED' },
        data: expect.objectContaining({ status: 'CONFIRMED', confirmedAt: expect.any(Date) }),
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'ACCOUNT_DELETION_REQUEST_CONFIRMED' }),
      }),
    );
  });

  it('cancels a confirmed request while processing has not begun', async () => {
    tx.accountDeletionRequest.findFirst.mockResolvedValueOnce(deletionRequest('CONFIRMED'));
    tx.accountDeletionRequest.findUnique.mockResolvedValue(deletionRequest('CANCELLED'));

    await expect(repository.cancel(userId)).resolves.toMatchObject({
      request: { id: requestId, status: 'CANCELLED', cancelledAt: requestedAt.toISOString() },
    });
    expect(tx.accountDeletionRequest.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: requestId,
          userId,
          status: { in: ['REQUESTED', 'CONFIRMED'] },
          processingStartedAt: null,
        },
        data: expect.objectContaining({ status: 'CANCELLED', cancelledAt: expect.any(Date) }),
      }),
    );
  });

  it('does not cancel a request once processing has started', async () => {
    tx.accountDeletionRequest.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(deletionRequest('PROCESSING'));

    await expect(repository.cancel(userId)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.accountDeletionRequest.updateMany).not.toHaveBeenCalled();
  });

  it('returns no request for an account with no deletion history', async () => {
    await expect(repository.getLatest(userId)).resolves.toEqual({ request: null });
    expect(tx.accountDeletionRequest.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId } }),
    );
  });

  it('rejects request creation when the account is no longer active', async () => {
    tx.user.findFirst.mockResolvedValue(null);

    await expect(repository.request(userId)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
