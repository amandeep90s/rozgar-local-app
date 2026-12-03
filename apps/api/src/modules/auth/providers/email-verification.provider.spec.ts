import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaAuthAccountRepository } from '@/modules/auth/repositories/prisma-auth-account.repository.js';
import { EmailVerificationProvider } from './email-verification.provider.js';
import { TokenProvider } from './token.provider.js';
import { VerificationMailProvider } from './verification-mail.provider.js';

describe('EmailVerificationProvider', () => {
  const accounts = { verifyEmailToken: vi.fn(), resendVerificationToken: vi.fn() };
  const tokens = { hash: vi.fn(), createOpaqueToken: vi.fn() };
  const mail = { assertReady: vi.fn(), send: vi.fn() };
  let provider: EmailVerificationProvider;

  beforeEach(async () => {
    vi.resetAllMocks();
    tokens.createOpaqueToken.mockReturnValue('new-opaque-token');
    const module = await Test.createTestingModule({
      providers: [
        EmailVerificationProvider,
        { provide: PrismaAuthAccountRepository, useValue: accounts },
        { provide: TokenProvider, useValue: tokens },
        { provide: VerificationMailProvider, useValue: mail },
      ],
    }).compile();
    provider = module.get(EmailVerificationProvider);
    tokens.hash.mockReturnValue('token-hash');
  });

  it('passes only a token hash to the account repository', async () => {
    accounts.verifyEmailToken.mockResolvedValue(true);
    await provider.verify('plain-token');

    expect(accounts.verifyEmailToken).toHaveBeenCalledWith('token-hash', expect.any(Date));
  });

  it('rejects a used or expired verification token', async () => {
    accounts.verifyEmailToken.mockResolvedValue(false);
    await expect(provider.verify('invalid-token')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('replaces an eligible account token and emails the new link', async () => {
    accounts.resendVerificationToken.mockResolvedValue(true);

    await provider.resend({ email: 'user@example.com' });

    expect(mail.assertReady).toHaveBeenCalledOnce();
    expect(accounts.resendVerificationToken).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'user@example.com',
        tokenHash: 'token-hash',
        expiresAt: expect.any(Date),
        now: expect.any(Date),
      }),
    );
    const tokenRequest = accounts.resendVerificationToken.mock.calls[0]?.[0];
    if (!tokenRequest) throw new Error('Verification token request was not recorded');
    expect(tokenRequest.expiresAt.getTime() - tokenRequest.now.getTime()).toBe(24 * 60 * 60 * 1000);
    expect(mail.send).toHaveBeenCalledWith('user@example.com', 'new-opaque-token');
  });

  it('sends a generic notice without a token when the account is not eligible', async () => {
    accounts.resendVerificationToken.mockResolvedValue(false);

    await provider.resend({ email: 'user@example.com' });

    expect(mail.send).toHaveBeenCalledWith('user@example.com', undefined);
  });
});
