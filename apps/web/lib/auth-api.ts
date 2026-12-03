import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { headers } from 'next/headers';
import { API_V1_PREFIX } from '@repo/contracts';
import { getAuthApiBaseUrl } from '@/lib/api-base-url';

const allowedApiNamespaces = new Set([
  'account-deletion',
  'admin',
  'auth',
  'employers',
  'job-seeker',
  'jobs',
  'notifications',
  'public',
  'reports',
]);
const safePathSegment = /^[a-z\d][a-z\d._~-]*$/i;

function isAllowedApiPath(path: string) {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || path.includes('#')) {
    return false;
  }

  const [pathname = ''] = path.split('?', 2);
  const segments = pathname.slice(1).split('/');
  if (segments.some((segment) => !safePathSegment.test(segment))) {
    return false;
  }

  const namespace = segments[0];
  return namespace !== undefined && allowedApiNamespaces.has(namespace.toLowerCase());
}

export async function authApiFetch(path: string, init: RequestInit = {}) {
  if (!isAllowedApiPath(path)) {
    throw new Error('Authentication API path is not an allowed endpoint');
  }

  const [pathname = '', search = ''] = path.split('?', 2);
  const url = new URL(getAuthApiBaseUrl());
  url.pathname = `${API_V1_PREFIX}${pathname.split('/').map(encodeURIComponent).join('/')}`;
  url.search = new URLSearchParams(search).toString();

  const secret = process.env.AUTH_PROXY_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('AUTH_PROXY_SECRET must contain at least 32 bytes');
  }
  const requestHeaders = await headers();
  const forwardedIp = requestHeaders.get('x-forwarded-for');
  const ip = forwardedIp || (process.env.NODE_ENV === 'production' ? '' : '127.0.0.1');
  if (!isIP(ip)) {
    throw new Error('The trusted proxy must supply exactly one client IP');
  }
  const timestamp = Date.now().toString();
  const signature = createHmac('sha256', secret).update(`${timestamp}:${ip}`).digest('hex');
  const outgoingHeaders = new Headers(init.headers);
  outgoingHeaders.set('x-auth-client-ip', ip);
  outgoingHeaders.set('x-auth-client-time', timestamp);
  outgoingHeaders.set('x-auth-client-signature', signature);
  return fetch(url, {
    ...init,
    headers: outgoingHeaders,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
}
