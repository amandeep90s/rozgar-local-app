import { z } from "zod";

export const accountDeletionBlockersSchema = z.strictObject({
  openJobs: z.number().int().nonnegative(),
  withdrawableApplications: z.number().int().nonnegative(),
  applicationsRequiringSupport: z.number().int().nonnegative(),
  jobExamples: z
    .array(
      z.strictObject({
        id: z.uuid(),
        title: z.string(),
        status: z.enum(["PUBLISHED", "PAUSED", "PENDING_REVIEW"]),
      }),
    )
    .max(5),
  applicationExamples: z
    .array(
      z.strictObject({
        id: z.uuid(),
        title: z.string(),
        status: z.enum(["APPLIED", "REVIEWING", "SHORTLISTED", "CONTACTED"]),
      }),
    )
    .max(5),
});

export type AccountDeletionBlockers = z.infer<
  typeof accountDeletionBlockersSchema
>;
