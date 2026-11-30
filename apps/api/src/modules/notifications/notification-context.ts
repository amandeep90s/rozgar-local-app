import type { Request } from 'express';

export type NotificationRequest = Request & { user: { id: string } };
