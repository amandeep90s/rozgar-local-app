import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { AdminApiError, listAdminUsers } from '@/features/admin/admin-api';
import { AdminRouteFailure } from '@/features/admin/components/admin-route-failure';
import { AdminPageHeader } from '@/features/admin/components/admin-primitives';
import { UserSuspensionQueue } from '@/features/admin/components/user-suspension-queue';

export const metadata: Metadata = { title: 'User moderation' };

export default async function AdminUsersPage() {
  const t = await getTranslations('Admin');
  let data: Awaited<ReturnType<typeof listAdminUsers>>;
  try {
    data = await listAdminUsers({ page: 1, pageSize: 25 });
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 401) {
      redirect('/admin/login?reason=expired');
    }
    if (error instanceof AdminApiError && error.status === 403) {
      redirect('/admin/login?reason=not-admin');
    }
    console.error(
      'Admin user page data failed',
      error instanceof Error ? error.name : 'unknown error',
    );
    return <AdminRouteFailure />;
  }
  return (
    <>
      <AdminPageHeader title={t('usersTitle')} description={t('usersDescription')} />
      <UserSuspensionQueue initialData={data} />
    </>
  );
}
