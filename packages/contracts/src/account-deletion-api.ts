import { z } from "zod";

export const accountDeletionRequestStatusSchema = z.enum([
  "REQUESTED",
  "CONFIRMED",
  "PROCESSING",
  "COMPLETED",
  "CANCELLED",
  "FAILED",
]);

const accountDeletionRequestSchema = z.strictObject({
  id: z.uuid(),
  status: accountDeletionRequestStatusSchema,
  requestedAt: z.iso.datetime(),
  confirmedAt: z.iso.datetime().nullable(),
  processingStartedAt: z.iso.datetime().nullable(),
  completedAt: z.iso.datetime().nullable(),
  cancelledAt: z.iso.datetime().nullable(),
});

export const accountDeletionResponseSchema = z.strictObject({
  request: accountDeletionRequestSchema.nullable(),
});

export type AccountDeletionRequestStatus = z.infer<
  typeof accountDeletionRequestStatusSchema
>;
export type AccountDeletionResponse = z.infer<
  typeof accountDeletionResponseSchema
>;
