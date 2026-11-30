import { z } from "zod";
import { strongPasswordSchema } from "./password.js";

const email = z
  .email()
  .trim()
  .max(254)
  .transform((value) => value.normalize("NFC").toLowerCase());
const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export const registrationRequestSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  email,
  password: strongPasswordSchema,
  role: z.enum(["JOB_SEEKER", "EMPLOYER"]).optional(),
});

export const verifyEmailRequestSchema = z.strictObject({
  token,
});
export const resendVerificationRequestSchema = z.strictObject({ email });
export const loginRequestSchema = z.strictObject({
  email,
  password: z.string().min(1).max(128),
});
const googleExchangeFields = {
  code: z.string().min(1).max(4096),
  codeVerifier: z.string().regex(/^[A-Za-z0-9_-]{43,128}$/),
  nonce: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
};
export const googleAuthRequestSchema = z.discriminatedUnion("mode", [
  z.strictObject({ ...googleExchangeFields, mode: z.literal("login") }),
  z.strictObject({
    ...googleExchangeFields,
    mode: z.literal("signup"),
    role: z.enum(["JOB_SEEKER", "EMPLOYER"]),
  }),
  z.strictObject({ ...googleExchangeFields, mode: z.literal("link") }),
]);
export type GoogleAuthRequest = z.infer<typeof googleAuthRequestSchema>;
export const forgotPasswordRequestSchema = z.strictObject({ email });
export const resetPasswordRequestSchema = z.strictObject({
  token,
  password: strongPasswordSchema,
});
export const refreshRequestSchema = z.strictObject({ refreshToken: token });
export const preferredLanguageSchema = z.enum(["en", "pa", "hi"]);
export const updatePreferredLanguageRequestSchema = z.strictObject({
  preferredLanguage: preferredLanguageSchema,
});
export const updatePreferredLanguageResponseSchema = z.strictObject({
  preferredLanguage: preferredLanguageSchema,
});

export const acceptedResponseSchema = z.strictObject({
  accepted: z.literal(true),
});

export const sessionResponseSchema = z.strictObject({
  accessToken: z.string().min(1),
  refreshToken: token,
  accessExpiresIn: z.number().int().positive(),
  refreshExpiresIn: z.number().int().positive(),
});
export const currentUserResponseSchema = z.strictObject({
  id: z.uuid(),
  email: z.string().email(),
  name: z.string().nullable(),
  role: z.enum(["JOB_SEEKER", "EMPLOYER", "ADMIN"]),
});

export type RegistrationRequest = z.infer<typeof registrationRequestSchema>;
export type VerifyEmailRequest = z.infer<typeof verifyEmailRequestSchema>;
export type ResendVerificationRequest = z.infer<
  typeof resendVerificationRequestSchema
>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type ForgotPasswordRequest = z.infer<typeof forgotPasswordRequestSchema>;
export type ResetPasswordRequest = z.infer<typeof resetPasswordRequestSchema>;
export type RefreshRequest = z.infer<typeof refreshRequestSchema>;
export type PreferredLanguage = z.infer<typeof preferredLanguageSchema>;
export type UpdatePreferredLanguageRequest = z.infer<
  typeof updatePreferredLanguageRequestSchema
>;
export type SessionResponse = z.infer<typeof sessionResponseSchema>;
