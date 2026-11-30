import type { Prisma } from '@repo/db/generated';

type NotificationOutboxItem = Pick<
  Prisma.NotificationCreateManyInput,
  'userId' | 'type' | 'title' | 'body' | 'resourceType' | 'resourceId' | 'data'
>;

const emailEligibleTypes = new Set<NotificationOutboxItem['type']>([
  'APPLICATION_SUBMITTED',
  'APPLICATION_STATUS_CHANGED',
  'NEW_APPLICATION_RECEIVED',
  'EMPLOYER_VERIFICATION_APPROVED',
  'EMPLOYER_VERIFICATION_REJECTED',
  'EMPLOYER_VERIFICATION_NEEDS_INFO',
  'JOB_APPROVED',
  'JOB_REJECTED',
  'JOB_PAUSED',
  'JOB_REMOVED',
]);

export async function enqueueNotifications(
  tx: Prisma.TransactionClient,
  notifications: NotificationOutboxItem[],
) {
  if (notifications.length === 0) return;
  await tx.notificationOutbox.createMany({
    data: notifications.map((notification) => {
      const emailEligible =
        emailEligibleTypes.has(notification.type) ||
        (notification.type === 'SYSTEM' &&
          (notification.resourceType === 'REPORT' || notification.resourceType === 'JOB'));
      const emailStatus = emailEligible ? 'PENDING' : 'NOT_REQUIRED';
      return {
        ...notification,
        emailStatus,
      };
    }),
  });
}
