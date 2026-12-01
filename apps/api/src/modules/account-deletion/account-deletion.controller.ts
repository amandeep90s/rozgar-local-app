import { Controller, Get, Header, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { accountDeletionBlockersSchema } from '@repo/contracts';
import type { AccountDeletionRequestContext } from '@/modules/account-deletion/account-deletion-context.js';
import { AccountDeletionAuthGuard } from '@/modules/account-deletion/account-deletion-auth.guard.js';
import { AccountDeletionService } from '@/modules/account-deletion/services/account-deletion.service.js';
import { ApiZodResponse } from '@/openapi/schema-decorators.js';

@Controller('account-deletion')
@ApiTags('Account deletion')
@ApiBearerAuth('access-token')
@UseGuards(AccountDeletionAuthGuard)
export class AccountDeletionController {
  constructor(private readonly accountDeletion: AccountDeletionService) {}

  @Get('blockers')
  @ApiZodResponse(accountDeletionBlockersSchema)
  @Header('Cache-Control', 'no-store')
  getBlockers(@Req() request: AccountDeletionRequestContext) {
    return this.accountDeletion.getBlockers(request.user.id);
  }

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiServiceUnavailableResponse({
    description: 'Direct account deletion is not available yet',
  })
  @Header('Cache-Control', 'no-store')
  deleteAccount() {
    return this.accountDeletion.deleteAccount();
  }
}
