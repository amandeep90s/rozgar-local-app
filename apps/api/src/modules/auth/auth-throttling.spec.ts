import type { ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { shouldSkipAccountThrottle } from './auth-throttling.js';

describe('account auth throttling', () => {
  function createContext(path: string, body: unknown): ExecutionContext {
    const request = { path, body } as Request;
    return {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  }

  it('applies account throttling to verification resend requests', () => {
    expect(
      shouldSkipAccountThrottle(
        createContext('/auth/resend-verification', { email: 'user@example.com' }),
      ),
    ).toBe(false);
  });

  it('skips account throttling when the request has no usable email key', () => {
    expect(shouldSkipAccountThrottle(createContext('/auth/resend-verification', {}))).toBe(true);
  });
});
