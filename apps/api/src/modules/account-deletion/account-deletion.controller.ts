import { Controller, Get, Header, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { accountDeletionResponseSchema } from '@repo/contracts';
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

  @Get()
  @ApiZodResponse(accountDeletionResponseSchema)
  @Header('Cache-Control', 'no-store')
  getLatest(@Req() request: AccountDeletionRequestContext) {
    return this.accountDeletion.getLatest(request.user.id);
  }

  @Post()
  @HttpCode(200)
  @ApiZodResponse(accountDeletionResponseSchema)
  @Header('Cache-Control', 'no-store')
  requestDeletion(@Req() request: AccountDeletionRequestContext) {
    return this.accountDeletion.request(request.user.id);
  }

  @Post('confirm')
  @HttpCode(200)
  @ApiZodResponse(accountDeletionResponseSchema)
  @Header('Cache-Control', 'no-store')
  confirm(@Req() request: AccountDeletionRequestContext) {
    return this.accountDeletion.confirm(request.user.id);
  }

  @Post('cancel')
  @HttpCode(200)
  @ApiZodResponse(accountDeletionResponseSchema)
  @Header('Cache-Control', 'no-store')
  cancel(@Req() request: AccountDeletionRequestContext) {
    return this.accountDeletion.cancel(request.user.id);
  }
}
