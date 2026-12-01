import { Test } from '@nestjs/testing';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { AdminRecordNotFoundError, AdminStateConflictError } from '@/modules/admin/admin-errors.js';
import { PrismaUserSuspensionRepository } from './prisma-user-suspension.repository.js';

describe('PrismaUserSuspensionRepository', () => {
  const tx = {
    $queryRaw: vi.fn(),
    user: { findUnique: vi.fn(), update: vi.fn() },
    authSession: { updateMany: vi.fn() },
    auditLog: { create: vi.fn() },
  };
  const prisma = { client: { $transaction: vi.fn() } };
  const context = { actorId: 'admin-id', ipAddress: null, userAgent: null };
  let repository: PrismaUserSuspensionRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.client.$transaction.mockImplementation((operation) => operation(tx));
    const module = await Test.createTestingModule({
      providers: [PrismaUserSuspensionRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();
    repository = module.get(PrismaUserSuspensionRepository);
  });

  it('suspends an active employer, revokes sessions, and records the reason', async () => {
    tx.user.findUnique.mockResolvedValue({
      primaryRole: 'EMPLOYER',
      status: 'ACTIVE',
      deletedAt: null,
    });
    await expect(
      repository.changeStatus('user-id', { decision: 'SUSPEND', reason: 'Safety' }, context),
    ).resolves.toEqual({ id: 'user-id', status: 'SUSPENDED' });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 'user-id' },
      data: { status: 'SUSPENDED' },
    });
    expect(tx.authSession.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-id', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: 'admin-id',
        action: 'USER_SUSPEND',
        entityId: 'user-id',
        metadata: { fromStatus: 'ACTIVE', status: 'SUSPENDED', reason: 'Safety' },
      }),
    });
  });

  it('reactivates a suspended seeker without restoring revoked sessions', async () => {
    tx.user.findUnique.mockResolvedValue({
      primaryRole: 'JOB_SEEKER',
      status: 'SUSPENDED',
      deletedAt: null,
    });
    await expect(
      repository.changeStatus('user-id', { decision: 'REACTIVATE', reason: 'Resolved' }, context),
    ).resolves.toEqual({ id: 'user-id', status: 'ACTIVE' });
    expect(tx.authSession.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    { primaryRole: 'ADMIN', status: 'ACTIVE', deletedAt: null },
    { primaryRole: 'EMPLOYER', status: 'SUSPENDED', deletedAt: null },
    { primaryRole: 'EMPLOYER', status: 'ACTIVE', deletedAt: new Date() },
  ])('rejects accounts that cannot be suspended', async (user) => {
    tx.user.findUnique.mockResolvedValue(user);
    await expect(
      repository.changeStatus('user-id', { decision: 'SUSPEND', reason: 'Safety' }, context),
    ).rejects.toBeInstanceOf(AdminStateConflictError);
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(tx.authSession.updateMany).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('rejects a missing account', async () => {
    tx.user.findUnique.mockResolvedValue(null);
    await expect(
      repository.changeStatus('user-id', { decision: 'SUSPEND', reason: 'Safety' }, context),
    ).rejects.toBeInstanceOf(AdminRecordNotFoundError);
  });
});
