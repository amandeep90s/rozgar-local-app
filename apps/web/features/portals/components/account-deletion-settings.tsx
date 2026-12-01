'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProfileCard } from './profile-card';
import { getAccountDeletionBlockersAction } from '../portal-actions';
import { runPortalAction } from '../portal-client';

export function AccountDeletionSettings({ ownerId }: { ownerId: string }) {
  const t = useTranslations('AccountDeletion');
  const jobTranslations = useTranslations('Portal.jobsPage.statuses');
  const applicationTranslations = useTranslations('Applications.seeker.statuses');
  const blockersQuery = useQuery({
    queryKey: ['portal', 'account-deletion-blockers', ownerId],
    queryFn: () => runPortalAction(() => getAccountDeletionBlockersAction()),
    retry: false,
    refetchOnMount: 'always',
  });
  return (
    <div className="mt-6 w-full">
      <ProfileCard title={t('title')} description={t('description')}>
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p>{t('processingNotice')}</p>
        </div>

        <section className="space-y-3 rounded-2xl border border-auth-border p-4">
          <h3 className="font-semibold">{t('prerequisitesTitle')}</h3>
          <p className="text-sm text-auth-muted">{t('prerequisitesDescription')}</p>
          {blockersQuery.isPending && <p role="status">{t('prerequisitesLoading')}</p>}
          {blockersQuery.isError && (
            <div role="alert" className="space-y-2">
              <p className="text-sm text-destructive">{t('prerequisitesFailed')}</p>
              <Button variant="outline" onClick={() => void blockersQuery.refetch()}>
                {t('retry')}
              </Button>
            </div>
          )}
          {blockersQuery.data && (
            <div className="space-y-2 text-sm">
              {blockersQuery.data.openJobs > 0 && (
                <div className="space-y-2">
                  <p>
                    {t('openJobs', { count: blockersQuery.data.openJobs })}{' '}
                    <Link href="/employer/jobs" className="font-semibold underline">
                      {t('manageJobs')}
                    </Link>
                  </p>
                  {blockersQuery.data.jobExamples.length > 0 && (
                    <>
                      <p className="text-auth-muted">{t('showingExamples')}</p>
                      <ul className="list-inside list-disc space-y-1">
                        {blockersQuery.data.jobExamples.map((job) => (
                          <li key={job.id}>
                            <Link
                              href={`/employer/jobs/${job.id}`}
                              className="font-semibold underline"
                            >
                              {job.title}
                            </Link>{' '}
                            — {jobTranslations(job.status)}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
              {blockersQuery.data.withdrawableApplications > 0 && (
                <p>
                  {t('withdrawableApplications', {
                    count: blockersQuery.data.withdrawableApplications,
                  })}{' '}
                  <Link href="/job-seeker/applications" className="font-semibold underline">
                    {t('manageApplications')}
                  </Link>
                </p>
              )}
              {blockersQuery.data.applicationsRequiringSupport > 0 && (
                <p>
                  {t('applicationsRequiringSupport', {
                    count: blockersQuery.data.applicationsRequiringSupport,
                  })}{' '}
                  <Link href="/job-seeker/applications" className="font-semibold underline">
                    {t('manageApplications')}
                  </Link>
                </p>
              )}
              {blockersQuery.data.applicationExamples.length > 0 && (
                <div className="space-y-2">
                  <p className="text-auth-muted">{t('showingApplications')}</p>
                  <ul className="list-inside list-disc space-y-1">
                    {blockersQuery.data.applicationExamples.map((application) => (
                      <li key={application.id}>
                        {application.title} — {applicationTranslations(application.status)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {blockersQuery.data.openJobs === 0 &&
                blockersQuery.data.withdrawableApplications === 0 &&
                blockersQuery.data.applicationsRequiringSupport === 0 && (
                  <p>{t('noPrerequisites')}</p>
                )}
              <Button
                type="button"
                variant="outline"
                disabled={blockersQuery.isFetching}
                onClick={() => void blockersQuery.refetch()}
              >
                {t('refreshPrerequisites')}
              </Button>
            </div>
          )}
        </section>

        <Button variant="destructive" disabled>
          {t('deleteAccount')}
        </Button>
      </ProfileCard>
    </div>
  );
}
