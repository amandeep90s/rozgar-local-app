import { Injectable, UnauthorizedException } from '@nestjs/common';
import type {
  ForgotPasswordRequest,
  LoginRequest,
  GoogleAuthRequest,
  PreferredLanguage,
  ResendVerificationRequest,
  RegistrationRequest,
  ResetPasswordRequest,
} from '@repo/contracts';
import { PrismaAuthAccountRepository } from '@/modules/auth/repositories/prisma-auth-account.repository.js';
import { EmailVerificationProvider } from '@/modules/auth/providers/email-verification.provider.js';
import { LoginProvider } from '@/modules/auth/providers/login.provider.js';
import { GoogleAuthProvider } from '@/modules/auth/providers/google-auth.provider.js';
import { PasswordRecoveryProvider } from '@/modules/auth/providers/password-recovery.provider.js';
import { RegistrationProvider } from '@/modules/auth/providers/registration.provider.js';
import { SessionProvider } from '@/modules/auth/providers/session.provider.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly accounts: PrismaAuthAccountRepository,
    private readonly registration: RegistrationProvider,
    private readonly emailVerification: EmailVerificationProvider,
    private readonly loginProvider: LoginProvider,
    private readonly sessions: SessionProvider,
    private readonly passwordRecovery: PasswordRecoveryProvider,
    private readonly googleAuth: GoogleAuthProvider,
  ) {}

  register(input: RegistrationRequest): Promise<void> {
    return this.registration.register(input);
  }

  verifyEmail(token: string): Promise<void> {
    return this.emailVerification.verify(token);
  }

  resendEmailVerification(input: ResendVerificationRequest): Promise<void> {
    return this.emailVerification.resend(input);
  }

  login(input: LoginRequest) {
    return this.loginProvider.login(input);
  }

  google(input: GoogleAuthRequest, authorization?: string) {
    return this.googleAuth.authenticate(input, authorization);
  }

  refresh(refreshToken: string) {
    return this.sessions.refresh(refreshToken);
  }

  logout(refreshToken: string): Promise<void> {
    return this.sessions.logout(refreshToken);
  }

  currentUser(accessToken: string) {
    return this.sessions.currentUser(accessToken);
  }

  async updatePreferredLanguage(accessToken: string, preferredLanguage: PreferredLanguage) {
    const user = await this.sessions.currentUser(accessToken);
    const updated = await this.accounts.updatePreferredLanguage(user.id, preferredLanguage);
    if (!updated) throw new UnauthorizedException('Invalid session');
    return { preferredLanguage };
  }

  requestPasswordReset(input: ForgotPasswordRequest): Promise<void> {
    return this.passwordRecovery.requestReset(input);
  }

  resetPassword(input: ResetPasswordRequest): Promise<void> {
    return this.passwordRecovery.resetPassword(input);
  }
}
