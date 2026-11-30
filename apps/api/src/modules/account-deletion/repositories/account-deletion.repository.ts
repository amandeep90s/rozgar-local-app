import type { AccountDeletionResponse } from '@repo/contracts';

export abstract class AccountDeletionRepository {
  abstract getLatest(userId: string): Promise<AccountDeletionResponse>;
  abstract request(userId: string): Promise<AccountDeletionResponse>;
  abstract confirm(userId: string): Promise<AccountDeletionResponse>;
  abstract cancel(userId: string): Promise<AccountDeletionResponse>;
}
