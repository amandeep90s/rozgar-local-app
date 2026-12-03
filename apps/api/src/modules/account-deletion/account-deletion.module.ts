import { Module } from '@nestjs/common';
import { DatabaseModule } from '@/infrastructure/database/database.module.js';
import { AuthModule } from '@/modules/auth/auth.module.js';
import { AccountDeletionAuthGuard } from '@/modules/account-deletion/account-deletion-auth.guard.js';
import { AccountDeletionController } from '@/modules/account-deletion/account-deletion.controller.js';
import { PrismaAccountDeletionRepository } from '@/modules/account-deletion/repositories/prisma-account-deletion.repository.js';
import { AccountDeletionService } from '@/modules/account-deletion/services/account-deletion.service.js';
import { DeletionReauthenticationService } from '@/modules/account-deletion/services/deletion-reauthentication.service.js';
import { AccountDeletionEvidenceService } from '@/modules/account-deletion/services/account-deletion-evidence.service.js';
import { PrivateDocumentStorage } from '@/infrastructure/storage/private-document-storage.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [AccountDeletionController],
  providers: [
    AccountDeletionAuthGuard,
    AccountDeletionService,
    DeletionReauthenticationService,
    AccountDeletionEvidenceService,
    PrivateDocumentStorage,
    PrismaAccountDeletionRepository,
  ],
})
export class AccountDeletionModule {}
