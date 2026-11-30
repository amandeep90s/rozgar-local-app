'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { AccountDeletionRequestStatus } from '@repo/contracts';
import { AlertTriangle, RotateCw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ProfileCard } from './profile-card';
import {
  cancelAccountDeletionAction,
  confirmAccountDeletionAction,
  getAccountDeletionAction,
  requestAccountDeletionAction,
} from '../portal-actions';
import { PortalRequestError, runPortalAction } from '../portal-client';

type DialogAction = 'confirm' | 'cancel';
type MutationAction = 'request' | DialogAction;

const statusLabels = {
  REQUESTED: 'statusRequested',
  CONFIRMED: 'statusConfirmed',
  PROCESSING: 'statusProcessing',
  COMPLETED: 'statusCompleted',
  CANCELLED: 'statusCancelled',
  FAILED: 'statusFailed',
} satisfies Record<AccountDeletionRequestStatus, string>;

const statusDescriptions = {
  REQUESTED: 'descriptionRequested',
  CONFIRMED: 'descriptionConfirmed',
  PROCESSING: 'descriptionProcessing',
  COMPLETED: 'descriptionCompleted',
  CANCELLED: 'descriptionCancelled',
  FAILED: 'descriptionFailed',
} satisfies Record<AccountDeletionRequestStatus, string>;

export function AccountDeletionSettings({ ownerId }: { ownerId: string }) {
  const t = useTranslations('AccountDeletion');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<DialogAction | null>(null);
  const queryKey = ['portal', 'account-deletion', ownerId];
  const query = useQuery({
    queryKey,
    queryFn: () => runPortalAction(() => getAccountDeletionAction()),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (action: MutationAction) => {
      if (action === 'request') {
        return runPortalAction(() => requestAccountDeletionAction());
      }
      if (action === 'confirm') {
        return runPortalAction(() => confirmAccountDeletionAction());
      }
      return runPortalAction(() => cancelAccountDeletionAction());
    },
    onSuccess: async () => {
      setDialog(null);
      await queryClient.invalidateQueries({ queryKey });
    },
  });

  const request = query.data?.request ?? null;
  const canStartRequest =
    !!query.data && (!request || request.status === 'CANCELLED' || request.status === 'FAILED');
  const canConfirm = request?.status === 'REQUESTED';
  const canCancel = request?.status === 'REQUESTED' || request?.status === 'CONFIRMED';
  const errorMessage = query.error
    ? query.error instanceof PortalRequestError && query.error.status === 401
      ? t('sessionExpired')
      : t('loadFailed')
    : null;

  return (
    <div className="mt-6 w-full">
      <ProfileCard title={t('title')} description={t('description')}>
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p>{t('processingNotice')}</p>
        </div>

        {query.isPending && (
          <div role="status" className="flex items-center gap-3 text-sm text-auth-muted">
            <RotateCw className="size-4 animate-spin" aria-hidden="true" />
            {t('loading')}
          </div>
        )}

        {query.isError && (
          <div role="alert" className="space-y-3">
            <p className="text-sm text-destructive">{errorMessage}</p>
            <Button variant="outline" onClick={() => void query.refetch()}>
              <RotateCw className="size-4" aria-hidden="true" />
              {t('retry')}
            </Button>
          </div>
        )}

        {mutation.isError && dialog === null && (
          <p role="alert" className="text-sm text-destructive">
            {t('actionFailed')}
          </p>
        )}

        {request && (
          <div className="rounded-2xl border border-auth-border bg-auth-canvas/40 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="font-semibold text-auth-foreground">
                  {t(statusLabels[request.status])}
                </h3>
                <p className="mt-1 text-sm leading-6 text-auth-muted">
                  {t(statusDescriptions[request.status])}
                </p>
                <time className="mt-2 block text-xs text-auth-muted" dateTime={request.requestedAt}>
                  {t('requestedAt', {
                    date: new Intl.DateTimeFormat(locale, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(request.requestedAt)),
                  })}
                </time>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {canStartRequest && (
            <Button
              variant="destructive"
              disabled={mutation.isPending || query.isFetching}
              onClick={() => mutation.mutate('request')}
            >
              {mutation.isPending && mutation.variables === 'request'
                ? t('requesting')
                : t('requestDeletion')}
            </Button>
          )}
          {canConfirm && (
            <Button
              variant="destructive"
              disabled={mutation.isPending}
              onClick={() => setDialog('confirm')}
            >
              {t('confirmRequest')}
            </Button>
          )}
          {canCancel && (
            <Button
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => setDialog('cancel')}
            >
              {t('cancelRequest')}
            </Button>
          )}
        </div>

        {query.data && !request && <p className="text-sm text-auth-muted">{t('noRequest')}</p>}
      </ProfileCard>

      <AlertDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setDialog(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {dialog === 'confirm' ? t('confirmTitle') : t('cancelTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dialog === 'confirm' ? t('confirmDescription') : t('cancelDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {mutation.isError && (
            <p role="alert" className="text-sm text-destructive">
              {t('actionFailed')}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>{t('keepRequest')}</AlertDialogCancel>
            <AlertDialogAction
              variant={dialog === 'cancel' ? 'outline' : 'destructive'}
              disabled={mutation.isPending || dialog === null}
              onClick={(event) => {
                event.preventDefault();
                if (dialog) mutation.mutate(dialog);
              }}
            >
              {mutation.isPending
                ? t(dialog === 'confirm' ? 'confirming' : 'cancelling')
                : t(dialog === 'confirm' ? 'confirmAction' : 'cancelAction')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
