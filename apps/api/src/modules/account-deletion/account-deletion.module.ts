import { Module } from '@nestjs/common';
import { DatabaseModule } from '@/infrastructure/database/database.module.js';
import { AuthModule } from '@/modules/auth/auth.module.js';
import { AccountDeletionAuthGuard } from '@/modules/account-deletion/account-deletion-auth.guard.js';
import { AccountDeletionController } from '@/modules/account-deletion/account-deletion.controller.js';
import { AccountDeletionRepository } from '@/modules/account-deletion/repositories/account-deletion.repository.js';
import { PrismaAccountDeletionRepository } from '@/modules/account-deletion/repositories/prisma-account-deletion.repository.js';
import { AccountDeletionService } from '@/modules/account-deletion/services/account-deletion.service.js';
import { DeletionReauthenticationService } from '@/modules/account-deletion/services/deletion-reauthentication.service.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [AccountDeletionController],
  providers: [
    AccountDeletionAuthGuard,
    AccountDeletionService,
    DeletionReauthenticationService,
    { provide: AccountDeletionRepository, useClass: PrismaAccountDeletionRepository },
  ],
})
export class AccountDeletionModule {}
