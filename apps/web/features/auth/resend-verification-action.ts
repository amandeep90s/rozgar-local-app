'use server';

import { resendVerificationRequestSchema } from '@repo/contracts';
import { authApiFetch } from '@/lib/auth-api';

export async function resendVerificationEmail(
  input: unknown,
): Promise<'accepted' | 'invalid' | 'unavailable'> {
  const parsed = resendVerificationRequestSchema.safeParse(input);
  if (!parsed.success) return 'invalid';

  try {
    const response = await authApiFetch('/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    });
    if (response.status === 202) return 'accepted';
    if (response.status === 400) return 'invalid';
    console.error(`Verification resend failed with HTTP ${response.status}`);
  } catch (error) {
    console.error('Verification resend request failed', error);
  }
  return 'unavailable';
}
