# Admin APIs

## `GET /admin/dashboard`

Returns an administrative overview and the ten most recent audit events. The response is marked `Cache-Control: no-store`.

Authentication requires a valid access token in the `Authorization: Bearer <token>` header and an account whose primary role is `ADMIN`. Missing or invalid sessions receive `401`; authenticated non-admin users receive `403`.

The response contains:

- `users`: non-deleted user total, totals by primary role, and suspended users.
- `jobs`: total listings, published listings, and listings awaiting review.
- `employerVerifications`: pending, under-review, and needs-more-information counts.
- `reports`: open and under-review counts.
- `recentActivity`: the newest audit events, including action, entity, timestamp, and optional actor.

All list endpoints below are paginated with `page` (default `1`) and `pageSize` (default `25`, maximum `100`). They use the same admin authentication and `Cache-Control: no-store` behavior.

## Employer verification

- `GET /admin/employer-verifications?status=PENDING` lists the pending review queue. By default it includes `PENDING` and `UNDER_REVIEW`.
- `GET /admin/employer-verifications/:id` returns employer details and submitted document metadata.
- `PATCH /admin/employer-verifications/:id/documents/:documentId` approves or rejects a pending document. Rejection requires a note.
- `PATCH /admin/employer-verifications/:id` accepts `UNDER_REVIEW`, `APPROVE`, `REJECT`, or `NEEDS_MORE_INFO`. Rejection and more-information decisions require a note.

Approval is blocked while any submitted documents remain pending review. Final decisions, audit records, and employer notifications are written together.

## Job moderation

- `GET /admin/jobs` lists all jobs; an optional `status` filters the list.
- `GET /admin/jobs/:id` returns listing details and employer contact details.
- `PATCH /admin/jobs/:id/moderation` accepts `HIDE`, `RESTORE`, or `REMOVE`, with a required reason. Hiding applies to published jobs; only an admin can restore a hidden job. Restoration requires a completed, verified employer and an unexpired job. Removal also applies to hidden jobs. Legacy `APPROVE` and `REJECT` decisions apply to jobs pending review; approval requires a verified employer and an unexpired job.

Moderation state changes, audit records, and employer notifications are written together.

## Report triage

- `GET /admin/reports?status=OPEN` lists reports awaiting triage. By default it includes `OPEN` and `UNDER_REVIEW`.
- `GET /admin/reports/:id` returns the report, reporter, and available target details.
- `PATCH /admin/reports/:id` changes the status to `OPEN`, `UNDER_REVIEW`, `ACTION_TAKEN`, `DISMISSED`, or `CLOSED`, with a required review note. Closed reports cannot be reopened; completed/dismissed reports can be returned to review.

Status changes are audited; the reporter is notified when a report is resolved.

## Audit logs

- `GET /admin/audit-logs` supports filters for `actorId`, `action`, `entityType`, `entityId`, `from`, and `to`, in addition to pagination.

## User suspension

- `GET /admin/users` lists active and suspended seeker and employer accounts with pagination.
- `PATCH /admin/users/:id/suspension` accepts `SUSPEND` or `REACTIVATE` with a required reason. Admin accounts cannot be targeted. Suspension revokes sessions and hides published jobs while preserving their moderation status; eligible jobs become visible again after reactivation.
- New suspensions are disabled by default using `ADMIN_USER_SUSPENSION_ENABLED=false`. Set it to `true` only in an isolated test environment to perform the checks below; do not enable it outside testing until database concurrency, authorization, and end-to-end testing are complete. Reactivation remains available to avoid trapping suspended accounts.

On a validation machine, use a disposable database and test accounts. Keep the
flag disabled outside the test environment until validation is complete:

- With the flag off, verify suspension is rejected without changing account
  status and that reactivation remains available.
- With the flag on, verify only admins can suspend seekers or employers, admin
  accounts cannot be targeted, existing sessions are revoked, and each
  successful change records its reason in the audit log.
- For an employer with published jobs, verify suspension hides those jobs from
  public discovery and prevents new applications; reactivation restores only
  eligible jobs and does not restore revoked sessions.
- Send concurrent suspension requests for the same active account and verify
  only one succeeds, with one corresponding audit event. Exercise suspension
  concurrently with job publication and application attempts, and verify the
  final visibility and access restrictions match the account's final state.

Admins cannot change user roles.

Moderation reasons are currently bounded free text. The PRD calls for approved reason codes, evidence-retention rules, and escalation policies before launch; these API contracts should be updated once those policies are decided.
