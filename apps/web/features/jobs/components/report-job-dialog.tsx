'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { reportReasonSchema } from '@repo/contracts';
import { Flag } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { RequiredIndicator } from '@/components/form/required-indicator';
import { submitUserReportAction } from '@/features/portals/portal-actions';
import { PortalRequestError, runPortalAction } from '@/features/portals/portal-client';

const reportReasons = reportReasonSchema.options;

export function ReportJobDialog({
  jobId,
  employerId,
  isSignedIn,
}: {
  jobId: string;
  employerId: string;
  isSignedIn: boolean;
}) {
  const t = useTranslations('ReportSubmission');
  const [open, setOpen] = useState(false);
  const [targetType, setTargetType] = useState<'JOB' | 'EMPLOYER'>('JOB');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackKind, setFeedbackKind] = useState<'error' | 'success' | ''>('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason) return;
    setBusy(true);
    setFeedback('');
    setFeedbackKind('');
    const target =
      targetType === 'JOB' ? { type: 'JOB', id: jobId } : { type: 'EMPLOYER', id: employerId };
    try {
      await runPortalAction(() => submitUserReportAction({ target, reason, description }));
      setFeedback(t('success'));
      setFeedbackKind('success');
      setReason('');
      setDescription('');
      setOpen(false);
    } catch (error) {
      const status = error instanceof PortalRequestError ? error.status : 0;
      if (!(error instanceof PortalRequestError)) {
        console.error('Report submission failed', error);
      }
      setFeedback(
        status === 401
          ? t('signInRequired')
          : status === 404
            ? t('targetUnavailable')
            : status === 400
              ? t('invalidReport')
              : t('failed'),
      );
      setFeedbackKind('error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-3">
      {isSignedIn ? (
        <>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              setFeedback('');
              setFeedbackKind('');
              setOpen(true);
            }}
          >
            <Flag className="size-4" aria-hidden="true" />
            {t('report')}
          </Button>
          <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
              if (!busy) setOpen(nextOpen);
            }}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('title')}</DialogTitle>
                <DialogDescription>{t('description')}</DialogDescription>
              </DialogHeader>
              <form className="space-y-4" onSubmit={(event) => void submit(event)}>
                <label className="grid gap-1.5 text-sm font-medium">
                  <span>
                    {t('target')}
                    <RequiredIndicator />
                  </span>
                  <NativeSelect
                    aria-required="true"
                    value={targetType}
                    disabled={busy}
                    className="w-full **:data-[slot=native-select]:h-11 **:data-[slot=native-select]:rounded-xl"
                    onChange={(event) => {
                      if (event.currentTarget.value === 'JOB') setTargetType('JOB');
                      if (event.currentTarget.value === 'EMPLOYER') setTargetType('EMPLOYER');
                    }}
                  >
                    <NativeSelectOption value="JOB">{t('job')}</NativeSelectOption>
                    <NativeSelectOption value="EMPLOYER">{t('employer')}</NativeSelectOption>
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  <span>
                    {t('reason')}
                    <RequiredIndicator />
                  </span>
                  <NativeSelect
                    required
                    value={reason}
                    disabled={busy}
                    className="w-full **:data-[slot=native-select]:h-11 **:data-[slot=native-select]:rounded-xl"
                    onChange={(event) => setReason(event.currentTarget.value)}
                  >
                    <NativeSelectOption value="">{t('selectReason')}</NativeSelectOption>
                    {reportReasons.map((value) => (
                      <NativeSelectOption key={value} value={value}>
                        {t(`reasons.${value}`)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </label>
                <label htmlFor="report-description" className="grid gap-1.5 text-sm font-medium">
                  {t('details')}
                </label>
                <Textarea
                  id="report-description"
                  value={description}
                  maxLength={2000}
                  disabled={busy}
                  placeholder={t('detailsPlaceholder')}
                  onChange={(event) => setDescription(event.target.value)}
                />
                {feedback && feedbackKind === 'error' && (
                  <p role="alert" className="text-sm text-destructive">
                    {feedback}
                  </p>
                )}
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setOpen(false)}
                  >
                    {t('cancel')}
                  </Button>
                  <Button type="submit" disabled={busy || !reason}>
                    {busy ? t('submitting') : t('submit')}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </>
      ) : (
        <Link href="/login" className={buttonVariants({ variant: 'outline', className: 'w-full' })}>
          <Flag className="size-4" aria-hidden="true" />
          {t('signInToReport')}
        </Link>
      )}
      {feedback && !open && (
        <p
          role={feedbackKind === 'error' ? 'alert' : 'status'}
          className={
            feedbackKind === 'error' ? 'text-sm text-destructive' : 'text-sm text-emerald-700'
          }
        >
          {feedback}
        </p>
      )}
    </div>
  );
}
