import { Injectable } from '@nestjs/common';
import { AccountDeletionRepository } from '@/modules/account-deletion/repositories/account-deletion.repository.js';

@Injectable()
export class AccountDeletionService {
  constructor(private readonly accountDeletion: AccountDeletionRepository) {}

  getLatest(userId: string) {
    return this.accountDeletion.getLatest(userId);
  }

  request(userId: string) {
    return this.accountDeletion.request(userId);
  }

  confirm(userId: string) {
    return this.accountDeletion.confirm(userId);
  }

  cancel(userId: string) {
    return this.accountDeletion.cancel(userId);
  }
}
