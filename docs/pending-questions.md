# Pending Product and Operations Questions

**Status:** Awaiting product-owner and privacy-counsel answers  
**Purpose:** Record open decisions that affect private storage, account deletion, and Punjab pilot readiness.

## Pending feature status

Code review snapshot, 2 December 2026; this is not a production-readiness or
test-completion claim.

| Area                                                         | Status                                                                                                                        | Remaining work                                                                                                                                                                                                             |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account deletion                                             | **Not implemented.** Blocker information and re-authentication groundwork exist; the delete action is disabled.               | Add one confirmation, atomic blocker recheck, session revocation, a durable background worker with retries, and deletion of related data and uploads. Implement and validate backup/restore safeguards before enabling it. |
| Verification evidence cleanup                                | **Partial groundwork.** An internal Cloudinary cleanup step exists, but it is not connected to account deletion or scheduled. | Connect it to the confirmed deletion worker, coordinate in-flight uploads, persist failures for retry, and validate private access, provider deletion and backups.                                                         |
| Employer verification uploads                                | **Implemented but disabled by default.** The web page hides the upload form when the API flag is off.                         | Validate with synthetic documents in an isolated Cloudinary environment; obtain privacy approval before enabling real uploads.                                                                                             |
| New admin suspensions                                        | **Implemented but disabled by default.** Reactivation remains available.                                                      | Validate authorization, concurrent changes, session revocation, and job visibility/restoration before enabling outside testing.                                                                                            |
| Seeker photos, marketplace, authentication and notifications | **Implemented in code; not fully validated end to end.**                                                                      | Test provider configuration and complete browser/API journeys. Integrate photo removal into the future account-deletion worker.                                                                                            |
| Legal pages                                                  | Draft labels were removed; legal review has not been completed.                                                               | Confirm the operator's identity and contact/grievance details, retention and deletion procedures, and applicable legal obligations.                                                                                        |

For isolated testing only, set `CLOUDINARY_VERIFICATION_UPLOADS_ENABLED=true`
and `ADMIN_USER_SUSPENSION_ENABLED=true` in the test machine's root `.env`,
configure test Cloudinary credentials, and restart the API. Use synthetic files
and test accounts; keep both flags disabled outside testing until the required
checks and approvals are complete. See the [testing guidance](../README.md#employer-verification-evidence).

Individual user reporting is not required for the current scope; the existing
reporting UI covers jobs and employers. Other implemented features still require
validation and may reveal additional issues.

## 1. Storage provider

**Decision:** Use Cloudinary for employer verification evidence for now. Keep real uploads disabled until privacy approval and validation with synthetic files, including authorized access, expiry, deletion, and backup behavior.

Seeker profile photo upload, display, replacement, and removal are now implemented using Cloudinary. The configured Cloudinary credentials still need provider validation. Define and approve the separate photo privacy and retention policy before treating photo uploads as pilot-ready.

## 2. Privacy approval and deletion policy

**Decision:** Delete the user's account-related data and uploads, including records shared with other users. The user reports privacy approval of the policy and that nothing needs to be retained for legal holds. Capture the written approval and verify applicable legal obligations before enabling destructive processing.

The previously proposed 90-day evidence, seven-year history, and 30-day backup replay periods do not authorize retention of deleted-account data. Retention for active accounts and real evidence uploads still needs a defined and approved policy.

**Backup objective:** Deleted-account data should not remain in backups. Inventory database and Cloudinary backups and verify whether individual-account removal is supported. Where it is not, prevent restoration of affected data and expire affected backups; define and test restore safeguards and obtain privacy-counsel approval for legal exceptions. Immediate per-account purge has not been verified or implemented. Do not disable application-wide backups.

**Provider status:** Cloudinary credentials have been added to the local environment by the operator; account behavior and deletion capabilities have not been validated. AWS is planned but not yet in use. Database backup, point-in-time recovery, Cloudinary backup, and restoration behavior therefore remain unverified.

**Answer:** Deletion scope recorded; written approval, active-account retention, provider capabilities, and restore safeguards remain to be verified.

## 3. Seeker profile photos

**Decision:** Uploading a photo is optional, and a photo uploaded by a seeker may be viewed publicly. Cloudinary is used. The profile form requires explicit acknowledgement of public visibility before upload.

Upload, display to the owner and employers receiving applications, replacement, and removal are implemented. The API requests Cloudinary CDN invalidation on deletion. Define and approve retention; validate provider deletion and CDN behavior; verify backup handling; and include photos in the future account-deletion processor before pilot use.

## 4. Direct account deletion and processing

The product decision is to remove the separate user-visible request/cancel step. The user will confirm deletion once; access will then be revoked and deletion processed in the background. Internal processing records may still be needed for reliable retries and auditing. This direct flow is not implemented. The previous request, status, and cancellation UI/API have been removed. Existing database records remain untouched and must not be processed without fresh confirmation under the new flow.

Before confirmation, employers must close `PUBLISHED`, `PAUSED`, and `PENDING_REVIEW` jobs; drafts do not block deletion. Seekers must withdraw `APPLIED` and `REVIEWING` applications. `SHORTLISTED` and `CONTACTED` applications block deletion until resolved through employer or support intervention; `HIRED` and `REJECTED` do not block deletion but are included in the data to delete. The prerequisites must be rechecked atomically at confirmation. Blocker counts and pending-review job closure are implemented but need validation; atomic enforcement and support procedures are still pending.

Delete uploaded documents and related data, including shared records. Define retry, backup, and support procedures and document privacy approval before enabling processing.

The API now has an internal, unscheduled Cloudinary evidence-cleanup step for
employer accounts in `DELETION_PENDING`. It includes verified documents, leaves
database records intact for retry, and reports provider failures. Legacy
documents are checked under both Cloudinary delivery types; records without a
MIME type are checked as both image and PDF assets. This step is not connected
to the disabled deletion endpoint or a worker. Before connecting it, the
processor must prove fresh confirmation, coordinate in-flight uploads, persist
and retry failures, clean up other account data and photos, and address backups.

The internal read-only inspection counts selected resources, including jobs, applications, and reports linked to the account. It is not a complete data inventory, a consistent transactional snapshot, or a deletion processor.

**Answer:** Direct confirmation, background processing, marketplace prerequisites, deletion scope, and backup objective recorded; implementation, provider capabilities, restore safeguards, and written approval remain pending.

## 5. Punjab pilot ownership

Who will fill each operational role before the pilot begins?

- Pilot operations lead:
- Employer-support lead:
- Technical on-call owner:

**Answer:** Pending
