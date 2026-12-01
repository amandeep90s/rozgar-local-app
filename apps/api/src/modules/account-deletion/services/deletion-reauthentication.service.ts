import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { GoogleAuthRequest } from '@repo/contracts';
import type { Prisma } from '@repo/db/generated';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import {
  GOOGLE_FRESH_AUTH_CLOCK_SKEW_SECONDS,
  GOOGLE_FRESH_AUTH_MAX_AGE_SECONDS,
  GoogleIdentityProvider,
} from '@/modules/auth/providers/google-identity.provider.js';
import { PasswordProvider } from '@/modules/auth/providers/password.provider.js';
import { TokenProvider } from '@/modules/auth/providers/token.provider.js';
import { AuthService } from '@/modules/auth/services/auth.service.js';

const DELETION_REAUTHENTICATION_MAX_AGE_MS = 5 * 60 * 1000;

export type DeletionReauthentication =
  | { method: 'password'; password: string }
  | { method: 'google'; exchange: Extract<GoogleAuthRequest, { mode: 'login' }> };

// Confirmation must revalidate this snapshot and the session in its transaction.
export type DeletionCredentialEvidence =
  | {
      userId: string;
      sessionId: string;
      verifiedAt: number;
      method: 'password';
      passwordHash: string;
    }
  | {
      userId: string;
      sessionId: string;
      verifiedAt: number;
      method: 'google';
      googleSubject: string;
      authenticatedAt: number;
    };

@Injectable()
export class DeletionReauthenticationService {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordProvider,
    private readonly google: GoogleIdentityProvider,
    private readonly tokens: TokenProvider,
  ) {}

  async verify(
    accessToken: string,
    input: DeletionReauthentication,
  ): Promise<DeletionCredentialEvidence> {
    const session = this.tokens.verifyAccess(accessToken);
    const user = await this.auth.currentUser(accessToken);
    if (user.id !== session.userId || user.role === 'ADMIN') {
      throw new UnauthorizedException('Re-authentication failed');
    }
    const account = await this.prisma.client.user.findFirst({
      where: { id: user.id, status: 'ACTIVE', deletedAt: null },
      select: {
        passwordCredential: { select: { passwordHash: true } },
        authProviders: {
          where: { provider: 'GOOGLE' },
          select: { providerUserId: true },
        },
      },
    });
    if (!account) throw new UnauthorizedException('Re-authentication failed');

    if (input.method === 'password') {
      const passwordHash = account.passwordCredential?.passwordHash;
      if (!passwordHash || !(await this.passwords.verify(passwordHash, input.password))) {
        throw new UnauthorizedException('Re-authentication failed');
      }
      return {
        userId: user.id,
        sessionId: session.sessionId,
        verifiedAt: Date.now(),
        method: 'password',
        passwordHash,
      };
    }

    const identity = await this.google.verifyFresh(input.exchange);
    if (!account.authProviders.some((provider) => provider.providerUserId === identity.subject)) {
      throw new UnauthorizedException('Re-authentication failed');
    }
    return {
      userId: user.id,
      sessionId: session.sessionId,
      verifiedAt: Date.now(),
      method: 'google',
      googleSubject: identity.subject,
      authenticatedAt: identity.authenticatedAt,
    };
  }

  async revalidateInTransaction(
    tx: Prisma.TransactionClient,
    accessToken: string,
    evidence: DeletionCredentialEvidence,
  ): Promise<void> {
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${evidence.userId}::uuid FOR UPDATE`;
    await tx.$queryRaw`SELECT "id" FROM "auth_sessions" WHERE "id" = ${evidence.sessionId}::uuid FOR UPDATE`;

    const token = this.tokens.verifyAccess(accessToken);
    const now = Date.now();
    const nowSeconds = Math.floor(now / 1000);
    if (
      token.userId !== evidence.userId ||
      token.sessionId !== evidence.sessionId ||
      !Number.isFinite(evidence.verifiedAt) ||
      evidence.verifiedAt > now ||
      evidence.verifiedAt < now - DELETION_REAUTHENTICATION_MAX_AGE_MS ||
      (evidence.method === 'google' &&
        (!Number.isInteger(evidence.authenticatedAt) ||
          evidence.authenticatedAt > nowSeconds + GOOGLE_FRESH_AUTH_CLOCK_SKEW_SECONDS ||
          evidence.authenticatedAt < nowSeconds - GOOGLE_FRESH_AUTH_MAX_AGE_SECONDS))
    ) {
      throw new UnauthorizedException('Re-authentication failed');
    }

    const credential: Prisma.UserWhereInput =
      evidence.method === 'password'
        ? { passwordCredential: { is: { passwordHash: evidence.passwordHash } } }
        : {
            authProviders: { some: { provider: 'GOOGLE', providerUserId: evidence.googleSubject } },
          };
    const session = await tx.authSession.findFirst({
      where: {
        id: evidence.sessionId,
        userId: evidence.userId,
        revokedAt: null,
        expiresAt: { gt: new Date(now) },
        user: {
          status: 'ACTIVE',
          deletedAt: null,
          emailVerifiedAt: { not: null },
          primaryRole: { in: ['JOB_SEEKER', 'EMPLOYER'] },
          ...credential,
        },
      },
      select: { id: true },
    });
    if (!session) throw new UnauthorizedException('Re-authentication failed');
  }
}
