import { z } from "zod";
import { phoneNumberSchema } from "./contact.js";

const experienceLevelSchema = z.enum([
  "NO_EXPERIENCE",
  "ENTRY_LEVEL",
  "LESS_THAN_1_YEAR",
  "ONE_TO_THREE_YEARS",
  "THREE_TO_FIVE_YEARS",
  "FIVE_TO_TEN_YEARS",
  "TEN_PLUS_YEARS",
]);

export const jobSeekerPhotoUploadSchema = z.strictObject({
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  base64Data: z
    .string()
    .trim()
    .min(1)
    .max(6_990_508)
    .refine((value) => {
      if (value.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
        return false;
      }
      const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
      return (value.length / 4) * 3 - padding <= 5 * 1024 * 1024;
    }, "Photo must be valid Base64 and no larger than 5 MiB"),
});
export type JobSeekerPhotoUpload = z.infer<typeof jobSeekerPhotoUploadSchema>;

export const jobSeekerSkillsQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  search: z.string().trim().min(1).max(100).optional(),
});

export const jobSeekerSkillsResponseSchema = z.strictObject({
  items: z.array(z.strictObject({ id: z.uuid(), name: z.string() })),
  pageInfo: z.strictObject({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    hasNextPage: z.boolean(),
  }),
});

export const jobSeekerProfileUpdateSchema = z
  .strictObject({
    fullName: z.string().trim().min(1).max(200).optional(),
    phone: phoneNumberSchema.optional(),
    stateName: z.string().trim().min(1).max(100).optional(),
    cityName: z.string().trim().min(1).max(100).optional(),
    experienceLevel: experienceLevelSchema.optional(),
    experienceSummary: z.string().trim().max(2000).nullable().optional(),
    educationSummary: z.string().trim().max(2000).nullable().optional(),
    addressText: z.string().trim().max(500).nullable().optional(),
    skillIds: z.array(z.uuid()).max(50).optional(),
    showEmail: z.boolean().optional(),
    showPhone: z.boolean().optional(),
  })
  .refine(
    (value) =>
      !value.skillIds || new Set(value.skillIds).size === value.skillIds.length,
    { path: ["skillIds"], message: "Skills must not contain duplicates" },
  );

export const jobSeekerProfileResponseSchema = z.strictObject({
  id: z.uuid(),
  fullName: z.string().nullable(),
  email: z.string().email(),
  phone: z.string().nullable(),
  stateName: z.string().nullable(),
  cityName: z.string().nullable(),
  experienceLevel: experienceLevelSchema.nullable(),
  experienceSummary: z.string().nullable(),
  educationSummary: z.string().nullable(),
  addressText: z.string().nullable(),
  profilePhotoUrl: z.url().nullable(),
  skills: z.array(z.strictObject({ id: z.uuid(), name: z.string() })),
  showEmail: z.boolean(),
  showPhone: z.boolean(),
  completedAt: z.iso.datetime().nullable(),
});

export type JobSeekerProfileUpdate = z.infer<
  typeof jobSeekerProfileUpdateSchema
>;
export type JobSeekerProfileResponse = z.infer<
  typeof jobSeekerProfileResponseSchema
>;
export type JobSeekerSkillsQuery = z.infer<typeof jobSeekerSkillsQuerySchema>;
export type JobSeekerSkillsResponse = z.infer<
  typeof jobSeekerSkillsResponseSchema
>;
