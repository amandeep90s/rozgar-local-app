import { notFound } from 'next/navigation';
import { getPublicJob, PublicJobsApiError } from '@/features/jobs/public-jobs-api';
import { PublicJobDetail } from '@/features/jobs/components/public-job-detail';
import { getCurrentUser } from '@/features/auth/current-user';
import { getJobSeekerSavedJobState } from '@/features/portals/portal-api';

export const dynamic = 'force-dynamic';

export default async function PublicJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let job;
  try {
    job = await getPublicJob(id);
  } catch (error) {
    if (error instanceof PublicJobsApiError && error.status === 404) notFound();
    throw error;
  }
  const session = await getCurrentUser();
  const isJobSeeker = session.state === 'signed-in' && session.user.role === 'JOB_SEEKER';
  const isSignedIn = session.state === 'signed-in';
  const isSaved = isJobSeeker ? (await getJobSeekerSavedJobState(id)).saved : false;
  return (
    <PublicJobDetail
      job={job}
      isJobSeeker={isJobSeeker}
      isSignedIn={isSignedIn}
      isSaved={isSaved}
    />
  );
}
