import {
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  Patch,
  Post,
  UnauthorizedException,
  StandardSchemaValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  registrationRequestSchema,
  verifyEmailRequestSchema,
  resendVerificationRequestSchema,
  acceptedResponseSchema,
  loginRequestSchema,
  googleAuthRequestSchema,
  forgotPasswordRequestSchema,
  resetPasswordRequestSchema,
  refreshRequestSchema,
  updatePreferredLanguageRequestSchema,
  currentUserResponseSchema,
  sessionResponseSchema,
  updatePreferredLanguageResponseSchema,
  type RegistrationRequest,
  type VerifyEmailRequest,
  type ResendVerificationRequest,
  type LoginRequest,
  type GoogleAuthRequest,
  type ForgotPasswordRequest,
  type ResetPasswordRequest,
  type RefreshRequest,
  type UpdatePreferredLanguageRequest,
} from '@repo/contracts';
import { AuthService } from '@/modules/auth/services/auth.service.js';
import {
  ApiNoContentResponse,
  ApiValidatedBody,
  ApiZodResponse,
} from '@/openapi/schema-decorators.js';

@Controller('auth')
@ApiTags('Authentication')
@Throttle({ default: { limit: 30, ttl: 60_000 } })
@UsePipes(new StandardSchemaValidationPipe())
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(202)
  @ApiZodResponse(acceptedResponseSchema, 202)
  async register(@ApiValidatedBody(registrationRequestSchema) body: RegistrationRequest) {
    await this.auth.register(body);
    return { accepted: true };
  }

  @Post('verify-email')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(204)
  @ApiNoContentResponse('Email address verified')
  async verifyEmail(@ApiValidatedBody(verifyEmailRequestSchema) body: VerifyEmailRequest) {
    await this.auth.verifyEmail(body.token);
  }

  @Post('resend-verification')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(202)
  @ApiZodResponse(acceptedResponseSchema, 202)
  async resendVerification(
    @ApiValidatedBody(resendVerificationRequestSchema) body: ResendVerificationRequest,
  ) {
    await this.auth.resendEmailVerification(body);
    return { accepted: true };
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(200)
  @ApiZodResponse(sessionResponseSchema)
  @Header('Cache-Control', 'no-store')
  login(@ApiValidatedBody(loginRequestSchema) body: LoginRequest) {
    return this.auth.login(body);
  }

  @Post('google')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @ApiZodResponse(sessionResponseSchema)
  @Header('Cache-Control', 'no-store')
  google(
    @ApiValidatedBody(googleAuthRequestSchema) body: GoogleAuthRequest,
    @Headers('authorization') authorization?: string,
  ) {
    return this.auth.google(body, authorization);
  }

  @Post('refresh')
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @HttpCode(200)
  @ApiZodResponse(sessionResponseSchema)
  @Header('Cache-Control', 'no-store')
  refresh(@ApiValidatedBody(refreshRequestSchema) body: RefreshRequest) {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiNoContentResponse('Session revoked')
  async logout(@ApiValidatedBody(refreshRequestSchema) body: RefreshRequest) {
    await this.auth.logout(body.refreshToken);
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiZodResponse(currentUserResponseSchema)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  me(@Headers('authorization') authorization?: string) {
    if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedException('Invalid session');
    return this.auth.currentUser(authorization.slice(7));
  }

  @Patch('preferences')
  @ApiBearerAuth('access-token')
  @HttpCode(200)
  @ApiZodResponse(updatePreferredLanguageResponseSchema)
  @Header('Cache-Control', 'no-store')
  updatePreferences(
    @ApiValidatedBody(updatePreferredLanguageRequestSchema) body: UpdatePreferredLanguageRequest,
    @Headers('authorization') authorization?: string,
  ) {
    if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedException('Invalid session');
    return this.auth.updatePreferredLanguage(authorization.slice(7), body.preferredLanguage);
  }

  @Post('forgot-password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(202)
  @ApiZodResponse(acceptedResponseSchema, 202)
  async forgotPassword(@ApiValidatedBody(forgotPasswordRequestSchema) body: ForgotPasswordRequest) {
    await this.auth.requestPasswordReset(body);
    return { accepted: true };
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(204)
  @ApiNoContentResponse('Password reset completed')
  async resetPassword(@ApiValidatedBody(resetPasswordRequestSchema) body: ResetPasswordRequest) {
    await this.auth.resetPassword(body);
  }
}
