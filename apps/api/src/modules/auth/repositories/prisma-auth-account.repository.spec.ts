import { Test } from '@nestjs/testing';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { PrismaAuthAccountRepository } from './prisma-auth-account.repository.js';

describe('PrismaAuthAccountRepository registration roles', () => {
  const account = { id: 'user-id', emailVerifiedAt: null, status: 'ACTIVE' };
  const tx = {
    user: { create: vi.fn(), findUnique: vi.fn() },
    userAuthProvider: { create: vi.fn() },
    emailVerificationToken: { updateMany: vi.fn(), create: vi.fn() },
    $queryRaw: vi.fn(),
  };
  const prisma = {
    client: {
      user: { findUnique: vi.fn(), updateMany: vi.fn() },
      $transaction: vi.fn(),
    },
  };
  let repository: PrismaAuthAccountRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.client.$transaction.mockImplementation((operation) => operation(tx));
    tx.user.create.mockResolvedValue(account);
    const module = await Test.createTestingModule({
      providers: [PrismaAuthAccountRepository, { provide: PrismaService, useValue: prisma }],
    }).compile();
    repository = module.get(PrismaAuthAccountRepository);
  });

  it('creates a new employer with the selected role', async () => {
    prisma.client.user.findUnique.mockResolvedValue(null);
    await repository.findOrCreateRegistrationAccount({
      email: 'sam@example.com',
      name: 'Sam',
      passwordHash: 'hash',
      role: 'EMPLOYER',
    });
    expect(tx.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ primaryRole: 'EMPLOYER' }),
      }),
    );
  });

  it('does not change the role of an existing account', async () => {
    prisma.client.user.findUnique.mockResolvedValue(account);
    await expect(
      repository.findOrCreateRegistrationAccount({
        email: 'sam@example.com',
        name: 'Sam',
        passwordHash: 'hash',
        role: 'EMPLOYER',
      }),
    ).resolves.toEqual(account);
    expect(prisma.client.$transaction).not.toHaveBeenCalled();
  });

  it('replaces pending verification tokens only for an eligible account', async () => {
    const now = new Date();
    tx.user.findUnique.mockResolvedValueOnce({ id: 'user-id' }).mockResolvedValueOnce({
      id: 'user-id',
      status: 'ACTIVE',
      deletedAt: null,
      emailVerifiedAt: null,
      emailVerificationTokens: [{ pendingPasswordHash: 'pending-password-hash' }],
    });
    tx.emailVerificationToken.updateMany.mockResolvedValue({ count: 1 });
    tx.emailVerificationToken.create.mockResolvedValue({});

    await expect(
      repository.resendVerificationToken({
        email: 'sam@example.com',
        tokenHash: 'new-token-hash',
        expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        now,
      }),
    ).resolves.toBe(true);

    expect(tx.$queryRaw).toHaveBeenCalledOnce();
    expect(tx.emailVerificationToken.updateMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-id',
        consumedAt: null,
        pendingPasswordHash: { not: null },
      },
      data: { consumedAt: now, pendingPasswordHash: null },
    });
    expect(tx.emailVerificationToken.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-id',
        tokenHash: 'new-token-hash',
        pendingPasswordHash: 'pending-password-hash',
        expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
    });
  });

  it('does not issue verification tokens for missing or verified accounts', async () => {
    tx.user.findUnique.mockResolvedValueOnce(null);

    await expect(
      repository.resendVerificationToken({
        email: 'sam@example.com',
        tokenHash: 'new-token-hash',
        expiresAt: new Date(),
        now: new Date(),
      }),
    ).resolves.toBe(false);
    expect(tx.emailVerificationToken.create).not.toHaveBeenCalled();

    tx.user.findUnique.mockResolvedValueOnce({ id: 'user-id' }).mockResolvedValueOnce({
      id: 'user-id',
      status: 'ACTIVE',
      deletedAt: null,
      emailVerifiedAt: new Date(),
      emailVerificationTokens: [{ pendingPasswordHash: 'pending-password-hash' }],
    });

    await expect(
      repository.resendVerificationToken({
        email: 'sam@example.com',
        tokenHash: 'new-token-hash',
        expiresAt: new Date(),
        now: new Date(),
      }),
    ).resolves.toBe(false);
    expect(tx.emailVerificationToken.create).not.toHaveBeenCalled();
  });

  it('does not issue a token when no pending password hash can be recovered', async () => {
    tx.user.findUnique.mockResolvedValueOnce({ id: 'user-id' }).mockResolvedValueOnce({
      id: 'user-id',
      status: 'ACTIVE',
      deletedAt: null,
      emailVerifiedAt: null,
      emailVerificationTokens: [],
    });

    await expect(
      repository.resendVerificationToken({
        email: 'sam@example.com',
        tokenHash: 'new-token-hash',
        expiresAt: new Date(),
        now: new Date(),
      }),
    ).resolves.toBe(false);
    expect(tx.emailVerificationToken.create).not.toHaveBeenCalled();
  });

  it('updates the language preference only for an active account', async () => {
    prisma.client.user.updateMany.mockResolvedValue({ count: 1 });

    await expect(repository.updatePreferredLanguage('user-id', 'hi')).resolves.toBe(true);

    expect(prisma.client.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'user-id', status: 'ACTIVE', deletedAt: null },
      data: { preferredLanguage: 'hi' },
    });
  });

  it('reports when the account cannot be updated', async () => {
    prisma.client.user.updateMany.mockResolvedValue({ count: 0 });

    await expect(repository.updatePreferredLanguage('user-id', 'pa')).resolves.toBe(false);
  });
});
