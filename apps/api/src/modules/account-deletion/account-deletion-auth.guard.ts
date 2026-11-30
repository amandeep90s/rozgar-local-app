import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from '@/modules/auth/services/auth.service.js';
import type { AccountDeletionRequestContext } from '@/modules/account-deletion/account-deletion-context.js';

@Injectable()
export class AccountDeletionAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authorization = request.headers.authorization;
    if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException('Invalid session');
    }

    const token = authorization.slice(7);
    if (!token) throw new UnauthorizedException('Invalid session');

    const currentUser = await this.auth.currentUser(token);
    (request as AccountDeletionRequestContext).user = { id: currentUser.id };
    return true;
  }
}
