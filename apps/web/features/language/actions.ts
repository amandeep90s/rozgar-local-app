'use server';

import { hasLocale } from 'next-intl';
import { cookies } from 'next/headers';
import { updatePreferredLanguageResponseSchema } from '@repo/contracts';
import { accessCookie } from '@/features/auth/session-cookies';
import { localeCookie, locales } from '@/i18n/locales';
import { authApiFetch } from '@/lib/auth-api';

export async function setLocale(formData: FormData) {
  const locale = formData.get('locale');
  if (typeof locale !== 'string' || !hasLocale(locales, locale)) {
    throw new Error('Unsupported locale');
  }

  const store = await cookies();
  const accessToken = store.get(accessCookie)?.value;
  if (accessToken) {
    const response = await authApiFetch('/auth/preferences', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ preferredLanguage: locale }),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Could not save your language preference');
    const result = updatePreferredLanguageResponseSchema.safeParse(await response.json());
    if (!result.success || result.data.preferredLanguage !== locale) {
      throw new Error('The saved language preference was invalid');
    }
  }

  store.set(localeCookie, locale, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
}
