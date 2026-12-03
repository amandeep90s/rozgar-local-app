import { BadRequestException, Injectable } from '@nestjs/common';
import type { ResendVerificationRequest } from '@repo/contracts';
import { PrismaAuthAccountRepository } from '@/modules/auth/repositories/prisma-auth-account.repository.js';
import { TokenProvider } from './token.provider.js';
import { VerificationMailProvider } from './verification-mail.provider.js';

const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class EmailVerificationProvider {
  constructor(
    private readonly accounts: PrismaAuthAccountRepository,
    private readonly tokens: TokenProvider,
    private readonly mail: VerificationMailProvider,
  ) {}

  async verify(token: string): Promise<void> {
    const isVerified = await this.accounts.verifyEmailToken(this.tokens.hash(token), new Date());
    if (!isVerified) throw new BadRequestException('Invalid or expired verification link');
  }

  async resend(input: ResendVerificationRequest): Promise<void> {
    this.mail.assertReady();
    const now = new Date();
    const token = this.tokens.createOpaqueToken();
    const wasIssued = await this.accounts.resendVerificationToken({
      email: input.email,
      tokenHash: this.tokens.hash(token),
      expiresAt: new Date(now.getTime() + VERIFICATION_TOKEN_TTL_MS),
      now,
    });

    await this.mail.send(input.email, wasIssued ? token : undefined);
  }
}
