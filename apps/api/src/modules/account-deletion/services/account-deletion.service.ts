import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { AccountDeletionRepository } from '@/modules/account-deletion/repositories/account-deletion.repository.js';

@Injectable()
export class AccountDeletionService {
  constructor(private readonly accountDeletion: AccountDeletionRepository) {}

  getBlockers(userId: string) {
    return this.accountDeletion.getBlockers(userId);
  }

  deleteAccount(): never {
    throw new ServiceUnavailableException('Direct account deletion is not available yet');
  }
}
