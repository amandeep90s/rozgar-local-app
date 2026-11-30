import type { Request } from 'express';

export type AccountDeletionRequestContext = Request & { user: { id: string } };
