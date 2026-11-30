'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { resendVerificationFormSchema, type ResendVerificationFormValues } from '@repo/contracts';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormInput } from '@/components/form/form-input';
import { FieldGroup } from '@/components/ui/field';
import { AuthLayout, PreviewSubmit } from '@/features/auth/auth-layout';
import { useAuthErrorMessage } from '@/features/auth/use-auth-error-message';
import { resendVerificationEmail } from '@/features/auth/resend-verification-action';

export function ResendVerificationForm({ defaultEmail = '' }: { defaultEmail?: string }) {
  const t = useTranslations('Auth');
  const formatError = useAuthErrorMessage();
  const [result, setResult] = useState<'accepted' | 'invalid' | 'unavailable' | null>(null);
  const form = useForm<ResendVerificationFormValues>({
    resolver: zodResolver(resendVerificationFormSchema),
    defaultValues: { email: defaultEmail },
  });

  return (
    <div className="space-y-4">
      {result === 'accepted' && (
        <p role="status" className="text-sm leading-6">
          {t('resendVerificationAccepted')}
        </p>
      )}
      {result === 'invalid' && (
        <p role="alert" className="text-sm text-destructive">
          {t('resendVerificationInvalid')}
        </p>
      )}
      {result === 'unavailable' && (
        <p role="alert" className="text-sm text-destructive">
          {t('resendVerificationUnavailable')}
        </p>
      )}
      <form
        method="post"
        noValidate
        onSubmit={form.handleSubmit(async (values) => {
          setResult(null);
          setResult(await resendVerificationEmail(values));
        })}
      >
        <FieldGroup>
          <FormInput
            control={form.control}
            formatError={formatError}
            name="email"
            label={t('email')}
            requiredIndicator
            aria-required="true"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
          />
        </FieldGroup>
        <div className="mt-8">
          <PreviewSubmit disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting
              ? t('resendVerificationSubmitting')
              : t('resendVerificationAction')}
          </PreviewSubmit>
        </div>
      </form>
    </div>
  );
}

export function ResendVerificationPage() {
  const t = useTranslations('Auth');

  return (
    <AuthLayout
      title={t('resendVerificationTitle')}
      description={t('resendVerificationDescription')}
    >
      <ResendVerificationForm />
    </AuthLayout>
  );
}
