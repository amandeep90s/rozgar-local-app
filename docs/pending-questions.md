# Pending Product and Operations Questions

**Status:** Awaiting product-owner and privacy-counsel answers  
**Purpose:** Record open decisions that affect private storage, account deletion, and Punjab pilot readiness.

## 1. Storage provider

Should AWS S3 replace Cloudinary for private employer verification evidence? If S3 is approved, should seeker profile images use the same provider and storage setup?

The recommended starting point is a private S3 bucket in `ap-south-1` (Mumbai), with public access blocked and authorized, short-lived access only. Keep real uploads disabled until upload, download, expiry, deletion, and backup behavior have been validated with synthetic files.

**Answer:** Pending

## 2. Privacy approval and retention schedule

Can privacy counsel approve the retention schedule and its legal exceptions before real evidence uploads or destructive account-deletion processing are enabled?

The PRD currently records these as provisional values:

- Verification evidence: 90 days after final review.
- Application, status, report, and audit history: 7 years.
- Backup deletion replay protection: 30 days.

Confirm or revise each period, define legal-hold exceptions, and specify how approved deletions are reflected in backups.

**Answer:** Pending

## 3. Seeker profile-photo access

Who should be able to view a seeker’s profile photo: only the seeker, or also employers receiving that seeker’s application? Define authorization, retention, and deletion behavior before photo upload is implemented.

**Answer:** Pending

## 4. Account-deletion cancellation and processing

Until what point can a user cancel an account-deletion request? Define how processing failures are retried and how legal holds affect deletion. Confirm how the processor handles employer jobs and seeker applications when their current statuses do not allow automatic closure or withdrawal.

**Answer:** Pending

## 5. Punjab pilot ownership

Who will fill each operational role before the pilot begins?

- Pilot operations lead:
- Employer-support lead:
- Technical on-call owner:

**Answer:** Pending
