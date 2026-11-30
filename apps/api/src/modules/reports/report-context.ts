import type { Request } from 'express';

export interface ReportRequest extends Request {
  user: { id: string };
}
