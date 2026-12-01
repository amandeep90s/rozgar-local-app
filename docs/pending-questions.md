# Pending Product and Operations Questions

**Status:** Awaiting product-owner and privacy-counsel answers  
**Purpose:** Record open decisions that affect private storage, account deletion, and Punjab pilot readiness.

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

The internal read-only inspection counts selected resources, including jobs, applications, and reports linked to the account. It is not a complete data inventory, a consistent transactional snapshot, or a deletion processor.

**Answer:** Direct confirmation, background processing, marketplace prerequisites, deletion scope, and backup objective recorded; implementation, provider capabilities, restore safeguards, and written approval remain pending.

## 5. Punjab pilot ownership

Who will fill each operational role before the pilot begins?

- Pilot operations lead:
- Employer-support lead:
- Technical on-call owner:

**Answer:** Pending
