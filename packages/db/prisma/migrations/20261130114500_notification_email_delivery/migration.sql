CREATE TYPE "NotificationEmailStatus" AS ENUM (
    'NOT_REQUIRED',
    'PENDING',
    'SENT',
    'SKIPPED',
    'FAILED'
);

ALTER TABLE "notification_outbox"
ADD COLUMN "emailStatus" "NotificationEmailStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
ADD COLUMN "emailAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "emailNextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "emailSentAt" TIMESTAMP(3),
ADD COLUMN "emailFailedAt" TIMESTAMP(3),
ADD COLUMN "emailLastError" VARCHAR(100);

CREATE INDEX "notification_outbox_email_due_idx"
ON "notification_outbox"("emailStatus", "emailNextAttemptAt", "createdAt");
