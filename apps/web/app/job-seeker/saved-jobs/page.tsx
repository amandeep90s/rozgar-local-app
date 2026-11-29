import { SavedJobs } from '@/features/jobs/components/saved-jobs';
import { listJobSeekerSavedJobs } from '@/features/portals/portal-api';

export default async function JobSeekerSavedJobsPage() {
  const initialData = await listJobSeekerSavedJobs();
  return <SavedJobs initialData={initialData} />;
}
