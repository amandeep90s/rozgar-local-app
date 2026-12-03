export type GoogleIdentity = { subject: string; email: string; name: string | null };

export type LoginAccount = {
  id: string;
  status: string;
  deletedAt: Date | null;
  emailVerifiedAt: Date | null;
  passwordCredential: { passwordHash: string } | null;
};
