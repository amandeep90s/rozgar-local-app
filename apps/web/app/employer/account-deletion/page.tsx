import { getCurrentUser } from '@/features/auth/current-user';
import { AccountDeletionSettings } from '@/features/portals/components/account-deletion-settings';

export default async function EmployerAccountDeletionPage() {
  const session = await getCurrentUser();
  const ownerId = session.state === 'signed-in' ? session.user.id : 'session-unavailable';
  return <AccountDeletionSettings ownerId={ownerId} />;
}
