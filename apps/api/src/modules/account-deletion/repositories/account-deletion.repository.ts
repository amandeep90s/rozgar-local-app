import type { AccountDeletionBlockers } from '@repo/contracts';

export abstract class AccountDeletionRepository {
  abstract getBlockers(userId: string): Promise<AccountDeletionBlockers>;
}
