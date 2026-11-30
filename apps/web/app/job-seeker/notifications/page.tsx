import { getCurrentUser } from '@/features/auth/current-user';
import { NotificationsInbox } from '@/features/portals/components/notifications-inbox';

export default async function JobSeekerNotificationsPage() {
  const session = await getCurrentUser();
  const ownerId = session.state === 'signed-in' ? session.user.id : 'session-unavailable';
  return <NotificationsInbox role="job-seeker" ownerId={ownerId} />;
}
