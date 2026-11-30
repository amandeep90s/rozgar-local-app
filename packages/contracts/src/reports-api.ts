import { z } from "zod";

export const reportReasonSchema = z.enum([
  "FAKE_JOB",
  "FRAUD_OR_SCAM",
  "REQUESTS_MONEY",
  "MISLEADING_INFORMATION",
  "DISCRIMINATION",
  "HARASSMENT_OR_ABUSE",
  "IMPERSONATION",
  "UNSAFE_WORK",
  "SPAM",
  "OTHER",
]);

const reportTargetSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("JOB"), id: z.uuid() }),
  z.strictObject({ type: z.literal("EMPLOYER"), id: z.uuid() }),
  z.strictObject({ type: z.literal("USER"), id: z.uuid() }),
]);

export const createReportSchema = z.strictObject({
  target: reportTargetSchema,
  reason: reportReasonSchema,
  description: z.string().trim().max(2000).optional(),
});

export const reportSubmissionResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.literal("OPEN"),
  createdAt: z.iso.datetime(),
});

export type CreateReport = z.infer<typeof createReportSchema>;
export type ReportSubmissionResponse = z.infer<
  typeof reportSubmissionResponseSchema
>;
