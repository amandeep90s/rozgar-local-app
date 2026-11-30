'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { Bell, Check, ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import type { NotificationsListResponse } from '@repo/contracts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProfileCard } from './profile-card';
import {
  listNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from '../portal-actions';
import { PortalRequestError, runPortalAction } from '../portal-client';
import type { PortalRole } from '../portal-config';

const pageSize = 20;

export function NotificationsInbox({ role, ownerId }: { role: PortalRole; ownerId: string }) {
  const t = useTranslations('Notifications');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const queryKey = ['portal', 'notifications', ownerId, page];
  const query = useQuery({
    queryKey,
    queryFn: () => runPortalAction(() => listNotificationsAction({ page, pageSize })),
    retry: false,
  });
  const invalidateNotifications = () =>
    queryClient.invalidateQueries({ queryKey: ['portal', 'notifications', ownerId] });
  const markRead = useMutation({
    mutationFn: (id: string) => runPortalAction(() => markNotificationReadAction(id)),
    onSuccess: invalidateNotifications,
  });
  const markAllRead = useMutation({
    mutationFn: () => runPortalAction(() => markAllNotificationsReadAction()),
    onSuccess: invalidateNotifications,
  });

  const errorMessage = query.error
    ? query.error instanceof PortalRequestError && query.error.status === 401
      ? t('sessionExpired')
      : t('loadFailed')
    : null;
  const mutationFailed = markRead.isError || markAllRead.isError;
  const notificationRows: NotificationsListResponse['items'] = query.data?.items ?? [];
  const totalPages = query.data ? Math.max(Math.ceil(query.data.pageInfo.total / pageSize), 1) : 1;

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      <section className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-[#153d2c] via-[#145b3a] to-[#16764b] px-5 py-6 text-white shadow-sm sm:px-8 sm:py-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-12 -z-10 size-64 rounded-full border-36 border-white/5"
        />
        <div className="relative flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-emerald-100">
            <Bell className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('title')}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50/85">
              {role === 'employer' ? t('employerDescription') : t('seekerDescription')}
            </p>
          </div>
        </div>
      </section>

      {query.isPending && (
        <div
          role="status"
          className="flex min-h-48 items-center justify-center rounded-2xl border border-auth-border bg-auth-surface text-sm text-auth-muted shadow-sm"
        >
          <span className="flex items-center gap-3">
            <RotateCw className="size-5 animate-spin text-auth-primary" aria-hidden="true" />
            {t('loading')}
          </span>
        </div>
      )}

      {query.isError && (
        <div
          role="alert"
          className="flex flex-col items-center gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-8 text-center text-sm text-rose-800"
        >
          <p>{errorMessage}</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            <RotateCw className="size-4" aria-hidden="true" />
            {t('retry')}
          </Button>
        </div>
      )}

      {query.data && (
        <ProfileCard title={t('inboxTitle')} description={t('inboxDescription')}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Badge
              variant="outline"
              className="w-fit rounded-full border-auth-primary/20 bg-auth-primary/5 px-3 py-1 text-auth-primary"
            >
              {t('unreadCount', { count: query.data.unreadCount })}
            </Badge>
            {query.data.unreadCount > 0 && (
              <Button
                variant="outline"
                disabled={markAllRead.isPending}
                onClick={() => markAllRead.mutate()}
              >
                <Check className="size-4" aria-hidden="true" />
                {markAllRead.isPending ? t('markingAllRead') : t('markAllRead')}
              </Button>
            )}
          </div>

          {mutationFailed && (
            <p role="alert" className="text-sm text-destructive">
              {t('actionFailed')}
            </p>
          )}

          {notificationRows.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-auth-border bg-auth-canvas/60 px-5 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-auth-primary/10 text-auth-primary">
                <Bell className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-4 font-medium">{t('empty')}</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {notificationRows.map((notification) => (
                <li
                  key={notification.id}
                  className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
                    notification.readAt
                      ? 'border-auth-border bg-auth-canvas/40'
                      : 'border-auth-primary/25 bg-auth-primary/5'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          notification.readAt ? 'bg-transparent' : 'bg-auth-primary'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-semibold text-auth-foreground">
                            {notification.title}
                          </h2>
                          {!notification.readAt && (
                            <Badge className="rounded-full bg-auth-primary px-2.5 text-xs text-white hover:bg-auth-primary">
                              {t('unread')}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm leading-6 whitespace-pre-wrap text-auth-muted">
                          {notification.body}
                        </p>
                        <time
                          className="mt-2 block text-xs text-auth-muted"
                          dateTime={notification.createdAt}
                        >
                          {new Intl.DateTimeFormat(locale, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          }).format(new Date(notification.createdAt))}
                        </time>
                      </div>
                    </div>
                    {!notification.readAt && (
                      <Button
                        variant="outline"
                        className="self-start"
                        disabled={markRead.isPending || markAllRead.isPending}
                        onClick={() => markRead.mutate(notification.id)}
                      >
                        <Check className="size-4" aria-hidden="true" />
                        {markRead.isPending && markRead.variables === notification.id
                          ? t('markingRead')
                          : t('markRead')}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {query.data.pageInfo.total > pageSize && (
            <div className="flex items-center justify-between border-t border-auth-border pt-4">
              <Button
                variant="outline"
                disabled={page <= 1 || query.isFetching}
                onClick={() => setPage((current) => current - 1)}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                {t('previous')}
              </Button>
              <span className="text-sm text-auth-muted">{t('pageInfo', { page, totalPages })}</span>
              <Button
                variant="outline"
                disabled={!query.data.pageInfo.hasNextPage || query.isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                {t('next')}
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          )}
        </ProfileCard>
      )}
    </div>
  );
}
