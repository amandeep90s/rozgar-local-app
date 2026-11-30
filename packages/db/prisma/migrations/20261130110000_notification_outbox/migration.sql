CREATE TABLE "notification_outbox" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "resourceType" TEXT,
    "resourceId" UUID,
    "data" JSONB,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "lastError" VARCHAR(100),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_outbox_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "notifications"
ADD COLUMN "outboxId" UUID;

CREATE UNIQUE INDEX "notifications_outboxId_key" ON "notifications"("outboxId");

CREATE INDEX "notification_outbox_due_idx"
ON "notification_outbox"("processedAt", "failedAt", "nextAttemptAt", "createdAt");

ALTER TABLE "notification_outbox"
ADD CONSTRAINT "notification_outbox_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "notifications"
ADD CONSTRAINT "notifications_outboxId_fkey"
FOREIGN KEY ("outboxId") REFERENCES "notification_outbox"("id") ON DELETE SET NULL ON UPDATE CASCADE;
