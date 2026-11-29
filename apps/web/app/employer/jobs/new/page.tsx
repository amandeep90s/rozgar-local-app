import { redirect } from 'next/navigation';
import { getEmployerProfile } from '@/features/portals/portal-api';
import { EmployerJobForm } from '@/features/portals/components/employer-job-form';
import { listPublicJobCategories, listPublicSkills } from '@/features/jobs/public-jobs-api';

export default async function NewEmployerJobPage() {
  const profile = await getEmployerProfile();
  if (!profile?.completedAt) redirect('/employer/profile');
  const [categories, initialSkills] = await Promise.all([
    listPublicJobCategories(),
    listPublicSkills(),
  ]);
  return (
    <EmployerJobForm
      ownerId={profile.id}
      categories={categories.items}
      initialSkills={initialSkills}
    />
  );
}
