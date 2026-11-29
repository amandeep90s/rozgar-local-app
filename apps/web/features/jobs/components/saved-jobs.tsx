'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { SavedJobListResponse } from '@repo/contracts';
import { BookmarkX, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  listJobSeekerSavedJobsAction,
  removeJobSeekerSavedJobAction,
} from '@/features/portals/portal-actions';
import { PortalRequestError, runPortalAction } from '@/features/portals/portal-client';

export function SavedJobs({ initialData }: { initialData: SavedJobListResponse }) {
  const t = useTranslations('SavedJobs');
  const locale = useLocale();
  const [data, setData] = useState(initialData);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);

  async function loadPage(page: number) {
    setLoadingPage(true);
    setError('');
    try {
      const result = await runPortalAction(() =>
        listJobSeekerSavedJobsAction({ page, pageSize: data.pageInfo.pageSize }),
      );
      setData(result);
    } catch (cause) {
      if (!(cause instanceof PortalRequestError)) {
        console.error('Unable to load saved jobs', cause);
      }
      setError(t('requestFailed'));
    } finally {
      setLoadingPage(false);
    }
  }

  async function remove(jobId: string) {
    setBusyId(jobId);
    setError('');
    try {
      await runPortalAction(() => removeJobSeekerSavedJobAction(jobId));
    } catch (cause) {
      if (!(cause instanceof PortalRequestError)) {
        console.error('Unable to remove saved job', cause);
      }
      setError(t('removeFailed'));
      setBusyId(null);
      return;
    }
    setBusyId(null);

    const previousPage = data.items.length === 1 && data.pageInfo.page > 1;
    if (previousPage) {
      setData((current) => ({
        ...current,
        items: [],
        pageInfo: {
          ...current.pageInfo,
          total: Math.max(0, current.pageInfo.total - 1),
        },
      }));
      await loadPage(data.pageInfo.page - 1);
      return;
    }
    setData((current) => {
      const total = Math.max(0, current.pageInfo.total - 1);
      return {
        ...current,
        items: current.items.filter((item) => item.jobId !== jobId),
        pageInfo: {
          ...current.pageInfo,
          total,
          hasNextPage: current.pageInfo.page * current.pageInfo.pageSize < total,
        },
      };
    });
  }

  const totalPages = Math.max(1, Math.ceil(data.pageInfo.total / data.pageInfo.pageSize));

  return (
    <section className="w-full space-y-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="mt-2 text-sm text-auth-muted">{t('description')}</p>
      </header>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {data.items.length === 0 ? (
        data.pageInfo.total === 0 ? (
          <div className="rounded-2xl border border-dashed border-auth-border bg-auth-surface p-8 text-center">
            <BookmarkX className="mx-auto size-8 text-auth-muted" aria-hidden="true" />
            <p className="mt-3 text-auth-muted">{t('empty')}</p>
            <Link href="/jobs" className="mt-4 inline-flex font-medium text-auth-primary">
              {t('browseJobs')}
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-auth-border bg-auth-surface p-8 text-center">
            <p className="text-auth-muted">{t('emptyPage')}</p>
          </div>
        )
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {data.items.map((item) => {
            const job = item.job;
            const location = job ? [job.cityName, job.stateName].filter(Boolean).join(', ') : '';
            return (
              <li key={item.jobId}>
                <Card className="h-full border-auth-border bg-auth-surface text-auth-foreground">
                  <CardHeader>
                    <CardTitle className="text-lg tracking-tight">
                      {job ? (
                        <Link
                          href={`/jobs/${item.jobId}`}
                          className="text-auth-primary transition-colors hover:underline"
                        >
                          {job.title}
                        </Link>
                      ) : (
                        t('unavailable')
                      )}
                    </CardTitle>
                    <CardDescription className="text-auth-muted">
                      {job ? (job.employerName ?? t('employerFallback')) : t('unavailable')}
                    </CardDescription>
                    <CardAction>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busyId === item.jobId}
                        onClick={() => void remove(item.jobId)}
                      >
                        <BookmarkX aria-hidden="true" />
                        {busyId === item.jobId ? t('saving') : t('remove')}
                      </Button>
                    </CardAction>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {job && (
                      <p className="flex items-center gap-2 text-sm text-auth-muted">
                        <MapPin className="size-4 shrink-0 text-auth-primary" aria-hidden="true" />
                        {location || t('locationUnspecified')}
                      </p>
                    )}
                    <p className="text-xs text-auth-muted">
                      {t('savedAt', {
                        date: new Intl.DateTimeFormat(locale).format(new Date(item.savedAt)),
                      })}
                    </p>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {(data.pageInfo.total > data.pageInfo.pageSize || data.pageInfo.page > 1) && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-auth-muted">
            {t('page', { page: data.pageInfo.page, totalPages })}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={data.pageInfo.page <= 1 || loadingPage}
              onClick={() => void loadPage(data.pageInfo.page - 1)}
            >
              {t('previous')}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!data.pageInfo.hasNextPage || loadingPage}
              onClick={() => void loadPage(data.pageInfo.page + 1)}
            >
              {t('next')}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
