'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type {
  AdminUserListResponse,
  AdminUserSuspensionDecision,
  AdminUserSuspensionResponse,
} from '@repo/contracts';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  changeAdminUserSuspensionAction,
  listAdminUsersAction,
} from '@/features/admin/admin-actions';
import {
  useAdminErrorMessage,
  useAdminMutation,
  useAdminQuery,
} from '@/features/admin/admin-hooks';
import {
  AdminDataTable,
  AdminLoading,
  AdminNotice,
  AdminPagination,
  AdminStatusBadge,
} from './admin-primitives';

type User = AdminUserListResponse['items'][number];

export function UserSuspensionQueue({ initialData }: { initialData: AdminUserListResponse }) {
  const t = useTranslations('Admin');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<User | null>(null);
  const [reason, setReason] = useState('');
  const [saved, setSaved] = useState(false);
  const query = { page, pageSize: initialData.pageInfo.pageSize };
  const users = useAdminQuery(
    ['admin', 'users', query],
    () => listAdminUsersAction(query),
    page === 1 ? initialData : undefined,
  );
  const mutation = useAdminMutation<
    { id: string; body: AdminUserSuspensionDecision },
    AdminUserSuspensionResponse
  >(({ id, body }) => changeAdminUserSuspensionAction(id, body));
  const errorMessage = useAdminErrorMessage(users.error ?? mutation.error);
  if (!users.data) {
    if (users.isError) {
      return (
        <AdminNotice
          title={t('requestFailed')}
          message={errorMessage}
          onRetry={() => void users.refetch()}
          retryText={t('retry')}
        />
      );
    }
    return <AdminLoading label={t('loading')} />;
  }
  const data = users.data;

  function confirm() {
    if (!selected || !reason.trim()) return;
    mutation.mutate(
      {
        id: selected.id,
        body: {
          decision: selected.status === 'ACTIVE' ? 'SUSPEND' : 'REACTIVATE',
          reason: reason.trim(),
        },
      },
      {
        onSuccess: () => {
          setSelected(null);
          setReason('');
          setSaved(true);
        },
      },
    );
  }

  return (
    <div className="space-y-4">
      {users.isError && (
        <AdminNotice
          title={t('requestFailed')}
          message={errorMessage}
          onRetry={() => void users.refetch()}
          retryText={t('retry')}
        />
      )}
      {!data.suspensionEnabled && (
        <p className="text-sm text-auth-muted">{t('suspensionDisabled')}</p>
      )}
      {saved && (
        <p role="status" className="text-sm text-emerald-700">
          {t('saved')}
        </p>
      )}
      <Card>
        <CardContent className="p-0">
          <AdminDataTable<User>
            columns={[
              { header: t('userName'), cell: (user) => user.name ?? '—' },
              { header: t('email'), cell: (user) => user.email },
              { header: t('userRole'), cell: (user) => t(`userRoles.${user.primaryRole}`) },
              {
                header: t('status'),
                cell: (user) => (
                  <AdminStatusBadge status={user.status} label={t(`userStatuses.${user.status}`)} />
                ),
              },
              {
                header: t('action'),
                cell: (user) => (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      mutation.isPending || (user.status === 'ACTIVE' && !data.suspensionEnabled)
                    }
                    onClick={() => {
                      setSaved(false);
                      setReason('');
                      mutation.reset();
                      setSelected(user);
                    }}
                  >
                    {user.status === 'ACTIVE' ? t('suspendUser') : t('reactivateUser')}
                  </Button>
                ),
              },
            ]}
            rows={data.items}
            getRowKey={(user) => user.id}
            emptyTitle={t('noUsers')}
            emptyDescription={t('noUsersDescription')}
          />
          <AdminPagination
            page={data.pageInfo.page}
            pageSize={data.pageInfo.pageSize}
            total={data.pageInfo.total}
            hasNextPage={data.pageInfo.hasNextPage}
            onPageChange={setPage}
            summary={t('pageSummary', {
              page: data.pageInfo.page,
              pages: Math.max(1, Math.ceil(data.pageInfo.total / data.pageInfo.pageSize)),
              total: data.pageInfo.total,
            })}
            previousText={t('previous')}
            nextText={t('next')}
          />
        </CardContent>
      </Card>
      <AlertDialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setSelected(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selected?.status === 'ACTIVE' ? t('confirmSuspension') : t('confirmReactivation')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selected?.status === 'ACTIVE' ? t('suspensionEffects') : t('reactivationEffects')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <p className="text-sm font-medium">{selected?.email}</p>
          {mutation.isError && <AdminNotice title={t('requestFailed')} message={errorMessage} />}
          <label htmlFor="user-suspension-reason" className="text-sm font-medium">
            {t('moderationReason')}
          </label>
          <Textarea
            id="user-suspension-reason"
            aria-required="true"
            maxLength={2000}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>{t('cancel')}</AlertDialogCancel>
            <Button type="button" disabled={mutation.isPending || !reason.trim()} onClick={confirm}>
              {t('confirm')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
