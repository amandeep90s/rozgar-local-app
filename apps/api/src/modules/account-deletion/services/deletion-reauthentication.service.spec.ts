import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Prisma } from '@repo/db/generated';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { GoogleIdentityProvider } from '@/modules/auth/providers/google-identity.provider.js';
import { PasswordProvider } from '@/modules/auth/providers/password.provider.js';
import { TokenProvider } from '@/modules/auth/providers/token.provider.js';
import { AuthService } from '@/modules/auth/services/auth.service.js';
import { DeletionReauthenticationService } from './deletion-reauthentication.service.js';

describe('DeletionReauthenticationService', () => {
  const auth = { currentUser: vi.fn() };
  const prisma = { client: { user: { findFirst: vi.fn() } } };
  const passwords = { verify: vi.fn() };
  const google = { verifyFresh: vi.fn() };
  const tokens = { verifyAccess: vi.fn() };
  const exchange = {
    mode: 'login' as const,
    code: 'code',
    codeVerifier: 'a'.repeat(43),
    nonce: 'b'.repeat(43),
  };
  let service: DeletionReauthenticationService;

  beforeEach(async () => {
    vi.resetAllMocks();
    auth.currentUser.mockResolvedValue({ id: 'user-id', role: 'JOB_SEEKER' });
    tokens.verifyAccess.mockReturnValue({ userId: 'user-id', sessionId: 'session-id' });
    prisma.client.user.findFirst.mockResolvedValue({
      passwordCredential: { passwordHash: 'stored-hash' },
      authProviders: [{ providerUserId: 'linked-subject' }],
    });
    passwords.verify.mockResolvedValue(true);
    google.verifyFresh.mockResolvedValue({
      subject: 'linked-subject',
      authenticatedAt: Math.floor(Date.now() / 1000),
    });
    const module = await Test.createTestingModule({
      providers: [
        DeletionReauthenticationService,
        { provide: AuthService, useValue: auth },
        { provide: PrismaService, useValue: prisma },
        { provide: PasswordProvider, useValue: passwords },
        { provide: GoogleIdentityProvider, useValue: google },
        { provide: TokenProvider, useValue: tokens },
      ],
    }).compile();
    service = module.get(DeletionReauthenticationService);
  });

  it('verifies the authenticated account password and returns internal credential evidence', async () => {
    await expect(
      service.verify('access-token', { method: 'password', password: 'secret' }),
    ).resolves.toEqual({
      userId: 'user-id',
      sessionId: 'session-id',
      verifiedAt: expect.any(Number),
      method: 'password',
      passwordHash: 'stored-hash',
    });
    expect(auth.currentUser).toHaveBeenCalledWith('access-token');
    expect(passwords.verify).toHaveBeenCalledWith('stored-hash', 'secret');
  });

  it('rejects a wrong password or an account without a password credential', async () => {
    passwords.verify.mockResolvedValue(false);
    await expect(
      service.verify('access-token', { method: 'password', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    prisma.client.user.findFirst.mockResolvedValue({ passwordCredential: null, authProviders: [] });
    await expect(
      service.verify('access-token', { method: 'password', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('accepts a freshly authenticated linked Google identity only', async () => {
    await expect(service.verify('access-token', { method: 'google', exchange })).resolves.toEqual({
      userId: 'user-id',
      sessionId: 'session-id',
      verifiedAt: expect.any(Number),
      method: 'google',
      googleSubject: 'linked-subject',
      authenticatedAt: expect.any(Number),
    });
    google.verifyFresh.mockResolvedValue({ subject: 'another-subject' });
    await expect(
      service.verify('access-token', { method: 'google', exchange }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects administrators and unavailable accounts', async () => {
    tokens.verifyAccess.mockReturnValueOnce({ userId: 'admin-id', sessionId: 'session-id' });
    auth.currentUser.mockResolvedValueOnce({ id: 'admin-id', role: 'ADMIN' });
    await expect(
      service.verify('access-token', { method: 'password', password: 'secret' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    prisma.client.user.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.verify('access-token', { method: 'password', password: 'secret' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a session whose verified identity does not match the account', async () => {
    tokens.verifyAccess.mockReturnValue({ userId: 'other-user', sessionId: 'session-id' });
    await expect(
      service.verify('access-token', { method: 'password', password: 'secret' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.client.user.findFirst).not.toHaveBeenCalled();
  });

  it('locks and revalidates the session and password evidence in the transaction', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      authSession: { findFirst: vi.fn().mockResolvedValue({ id: 'session-id' }) },
    };
    const evidence = {
      userId: 'user-id',
      sessionId: 'session-id',
      verifiedAt: Date.now(),
      method: 'password' as const,
      passwordHash: 'stored-hash',
    };
    await service.revalidateInTransaction(
      tx as unknown as Prisma.TransactionClient,
      'access-token',
      evidence,
    );
    expect(tx.$queryRaw).toHaveBeenCalledTimes(2);
    expect(tx.$queryRaw.mock.calls[0][1]).toBe('user-id');
    expect(tx.$queryRaw.mock.calls[1][1]).toBe('session-id');
    expect(tx.authSession.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'session-id',
          userId: 'user-id',
          revokedAt: null,
          expiresAt: { gt: expect.any(Date) },
          user: expect.objectContaining({
            status: 'ACTIVE',
            passwordCredential: { is: { passwordHash: 'stored-hash' } },
          }),
        }),
      }),
    );
  });

  it('revalidates the linked Google subject and rejects an invalidated session or credential', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      authSession: { findFirst: vi.fn().mockResolvedValue(null) },
    };
    const evidence = {
      userId: 'user-id',
      sessionId: 'session-id',
      verifiedAt: Date.now(),
      method: 'google' as const,
      googleSubject: 'linked-subject',
      authenticatedAt: Math.floor(Date.now() / 1000),
    };
    await expect(
      service.revalidateInTransaction(
        tx as unknown as Prisma.TransactionClient,
        'access-token',
        evidence,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tx.authSession.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          user: expect.objectContaining({
            authProviders: { some: { provider: 'GOOGLE', providerUserId: 'linked-subject' } },
          }),
        }),
      }),
    );
  });

  it('rejects a different token session before checking credentials', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      authSession: { findFirst: vi.fn() },
    };
    tokens.verifyAccess.mockReturnValue({ userId: 'user-id', sessionId: 'other-session' });
    await expect(
      service.revalidateInTransaction(tx as unknown as Prisma.TransactionClient, 'access-token', {
        userId: 'user-id',
        sessionId: 'session-id',
        verifiedAt: Date.now(),
        method: 'password',
        passwordHash: 'stored-hash',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tx.authSession.findFirst).not.toHaveBeenCalled();
  });

  it('rejects Google authentication that expired while waiting for the transaction locks', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      authSession: { findFirst: vi.fn() },
    };
    await expect(
      service.revalidateInTransaction(tx as unknown as Prisma.TransactionClient, 'access-token', {
        userId: 'user-id',
        sessionId: 'session-id',
        verifiedAt: Date.now(),
        method: 'google',
        googleSubject: 'linked-subject',
        authenticatedAt: Math.floor(Date.now() / 1000) - 301,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tx.authSession.findFirst).not.toHaveBeenCalled();
  });

  it('rejects stale password evidence after acquiring the transaction locks', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      authSession: { findFirst: vi.fn() },
    };
    await expect(
      service.revalidateInTransaction(tx as unknown as Prisma.TransactionClient, 'access-token', {
        userId: 'user-id',
        sessionId: 'session-id',
        verifiedAt: Date.now() - 300_001,
        method: 'password',
        passwordHash: 'stored-hash',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tx.authSession.findFirst).not.toHaveBeenCalled();
  });
});
