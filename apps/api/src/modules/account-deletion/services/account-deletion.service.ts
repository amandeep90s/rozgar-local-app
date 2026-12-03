import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaAccountDeletionRepository } from '@/modules/account-deletion/repositories/prisma-account-deletion.repository.js';

@Injectable()
export class AccountDeletionService {
  constructor(private readonly accountDeletion: PrismaAccountDeletionRepository) {}

  getBlockers(userId: string) {
    return this.accountDeletion.getBlockers(userId);
  }

  deleteAccount(): never {
    throw new ServiceUnavailableException('Direct account deletion is not available yet');
  }
}
