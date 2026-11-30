import { z } from "zod";

export const notificationsQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const notificationTypeSchema = z.enum([
  "APPLICATION_SUBMITTED",
  "APPLICATION_STATUS_CHANGED",
  "NEW_APPLICATION_RECEIVED",
  "EMPLOYER_VERIFICATION_SUBMITTED",
  "EMPLOYER_VERIFICATION_APPROVED",
  "EMPLOYER_VERIFICATION_REJECTED",
  "EMPLOYER_VERIFICATION_NEEDS_INFO",
  "JOB_APPROVED",
  "JOB_REJECTED",
  "JOB_PAUSED",
  "JOB_REMOVED",
  "ACCOUNT_NOTICE",
  "SAFETY_NOTICE",
  "SYSTEM",
]);

export type NotificationType = z.infer<typeof notificationTypeSchema>;

const notificationSchema = z.strictObject({
  id: z.uuid(),
  type: notificationTypeSchema,
  title: z.string(),
  body: z.string(),
  resourceType: z.string().nullable(),
  resourceId: z.uuid().nullable(),
  readAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});

export const notificationsListResponseSchema = z.strictObject({
  items: z.array(notificationSchema),
  unreadCount: z.number().int().nonnegative(),
  pageInfo: z.strictObject({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    hasNextPage: z.boolean(),
  }),
});

export const notificationReadResponseSchema = z.strictObject({
  id: z.uuid(),
  readAt: z.iso.datetime(),
});

export const notificationsReadAllResponseSchema = z.strictObject({
  updatedCount: z.number().int().nonnegative(),
  readAt: z.iso.datetime(),
});

export type NotificationsQuery = z.infer<typeof notificationsQuerySchema>;
export type NotificationsListResponse = z.infer<
  typeof notificationsListResponseSchema
>;
export type NotificationReadResponse = z.infer<
  typeof notificationReadResponseSchema
>;
export type NotificationsReadAllResponse = z.infer<
  typeof notificationsReadAllResponseSchema
>;
