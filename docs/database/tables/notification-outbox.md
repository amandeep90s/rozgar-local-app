# `notification_outbox` (`NotificationOutbox`)

## Use case

Stores notification payloads and processing state for in-app notifications
and optional email delivery, including retry and failure information.

## Scalar fields

| Field                | Prisma type                                        | Purpose                                      |
| -------------------- | -------------------------------------------------- | -------------------------------------------- |
| `id`                 | `String` (UUID, generated)                         | Primary outbox identifier.                   |
| `userId`             | `String` (UUID)                                    | User who receives the notification.          |
| `type`               | `NotificationType`                                 | Notification category.                       |
| `title`              | `String`                                           | Notification heading.                        |
| `body`               | `String`                                           | Notification message.                        |
| `resourceType`       | `String?`                                          | Optional type/name of the related resource.  |
| `resourceId`         | `String?` (UUID)                                   | Optional identifier of the related resource. |
| `data`               | `Json?`                                            | Optional structured event data.              |
| `attempts`           | `Int` (default `0`)                                | In-app processing attempts.                  |
| `nextAttemptAt`      | `DateTime` (default now)                           | Next in-app processing attempt time.         |
| `processedAt`        | `DateTime?`                                        | Successful in-app processing time.           |
| `failedAt`           | `DateTime?`                                        | In-app processing failure time.              |
| `lastError`          | `String?` (max 100 chars)                          | Last in-app processing error code.           |
| `emailStatus`        | `NotificationEmailStatus` (default `NOT_REQUIRED`) | Email delivery status.                       |
| `emailAttempts`      | `Int` (default `0`)                                | Email delivery attempts.                     |
| `emailNextAttemptAt` | `DateTime` (default now)                           | Next email delivery attempt time.            |
| `emailSentAt`        | `DateTime?`                                        | Successful email delivery time.              |
| `emailFailedAt`      | `DateTime?`                                        | Email delivery failure time.                 |
| `emailLastError`     | `String?` (max 100 chars)                          | Last email delivery error code.              |
| `createdAt`          | `DateTime` (default now)                           | Outbox entry creation time.                  |

## Relations

- Belongs to one `User`; deleting the user cascades to their outbox entries.
- May have one `Notification`; deleting the outbox entry sets the
  notification's `outboxId` to null.
- `resourceType` and `resourceId` are polymorphic metadata, not Prisma
  foreign-key relations.

## Constraints and indexes

- `notification_outbox_due_idx` indexes `(processedAt, failedAt,
nextAttemptAt, createdAt)` for in-app processing.
- `notification_outbox_email_due_idx` indexes `(emailStatus,
emailNextAttemptAt, createdAt)` for email processing.

See the [database table index](./README.md) and
[Prisma schema](../../../packages/db/prisma/schema.prisma).
