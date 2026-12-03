import { expect, test } from '@playwright/test';
import { authApiFetch } from '@/lib/auth-api';

test('allows known API namespaces and rejects unsafe paths', async () => {
  const originalSecret = process.env.AUTH_PROXY_SECRET;
  const originalUrl = process.env.API_BASE_URL;
  process.env.AUTH_PROXY_SECRET = '';
  process.env.API_BASE_URL = 'http://127.0.0.1:3001';
  try {
    for (const [path, method] of [
      ['/job-seeker/profile/photo', 'POST'],
      ['/job-seeker/profile/photo', 'DELETE'],
      ['/job-seeker/profile/photo/other', undefined],
      ['/admin/users?page=1&pageSize=25', undefined],
      ['/admin/users/not-a-uuid/suspension', undefined],
      ['/admin/new-resource/action', undefined],
    ] as const) {
      await expect(authApiFetch(path, method ? { method } : undefined)).rejects.toThrow(
        'AUTH_PROXY_SECRET must contain at least 32 bytes',
      );
    }
    for (const path of [
      '/unapproved/resource',
      '/admin/../auth/login',
      '/admin/%2e%2e/auth/login',
      '//example.com/admin/users',
      'https://example.com/admin/users',
    ]) {
      await expect(authApiFetch(path)).rejects.toThrow(
        'Authentication API path is not an allowed endpoint',
      );
    }
  } finally {
    if (originalSecret === undefined) delete process.env.AUTH_PROXY_SECRET;
    else process.env.AUTH_PROXY_SECRET = originalSecret;
    if (originalUrl === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = originalUrl;
  }
});
