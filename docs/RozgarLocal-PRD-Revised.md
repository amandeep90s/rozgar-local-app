# RozgarLocal Revised Product Requirements Document

**Purpose:** Reconcile the current product requirements with the high-level solution architecture and the implementation present in the repository. This document defines the product problem, the MVP that will address it, what is already implemented, and what remains before a pilot.

| Document field   | Value                                                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| Product          | RozgarLocal                                                                                     |
| Version          | 2.0 revised baseline                                                                            |
| Prepared         | 27 November 2026                                                                                |
| Status updated   | 28 November 2026                                                                                |
| Market           | Punjab, India                                                                                   |
| Languages        | Punjabi, Hindi, English                                                                         |
| Status           | Product baseline for review; implementation and launch validation remain in progress            |
| Sources compared | Previous PRD (available in Git history) and `RozgarLocal_Solution_Architecture_and_Design.docx` |

## 1. Executive summary

RozgarLocal addresses a local hiring problem: job seekers often cannot find trustworthy nearby vacancies, while small employers rely on word of mouth and fragmented channels to reach suitable workers. The MVP must prove a complete, safe hiring loop in a defined Punjab pilot: an employer creates a business profile, passes verification, publishes a vacancy, a job seeker discovers and applies to it, and the employer can review and update the application while both sides receive clear status feedback.

The repository contains authentication, role-specific profiles, employer verification evidence intake and reviewer download code, public job discovery, applications and employer review, saved jobs, report intake, and notification inbox/read-state code. Verification uploads are disabled by default until private storage is validated. These slices have not yet been validated as an end-to-end marketplace. A database model, screen, or API for one slice is not counted as a completed user journey.

This revised PRD keeps the MVP deliberately focused. It retains the current single-role account behavior, email/password plus Google authentication, and the state/city profile location flow. It makes the architecture's alternative proposals explicit, identifies which are deferred, and prioritizes the missing transaction flows that directly solve the local hiring problem.

## 2. The problem and product outcome

### 2.1 Problem statement

Local workers, shop owners, contractors, and small businesses may have difficulty reaching one another through a reliable, searchable channel. Job seekers may not know which nearby businesses are hiring. Smaller employers may have limited ways to find suitable local candidates outside existing contacts. Informal hiring can also make it harder to evaluate whether a vacancy or employer is trustworthy and to understand what happened after applying.

### 2.2 Product outcome

RozgarLocal will provide one accessible marketplace where people can find local vacancies and employers can reach and manage local candidates. The MVP succeeds when a pilot cohort can complete the hiring loop with location-relevant listings, trustworthy employer status, clear application state, and usable mobile and multilingual interfaces.

### 2.3 Product principles

1. **Local first:** Begin in Punjab. Use canonical state and city values for the current profile flow and keep the data model extensible to other Indian states.
2. **Mobile first and low friction:** Support phone-sized screens, clear forms, and a short path from job discovery to applying.
3. **Trust with clear boundaries:** Phone or email access proves control of a contact method; it does not verify a business. Employer verification and job moderation are separate controls.
4. **Privacy by default:** Keep seeker contact information private except for the specific authorized employer audience the user permits.
5. **A usable core before advanced matching:** Validate listings, applications, and hiring feedback before adding proximity ranking, recommendations, or paid placement.
6. **Language inclusion:** Support Punjabi, Hindi, and English for interface text. Display user-created job content in its original language.
7. **One deployable backend to start:** Use the NestJS modular monolith and clear capability boundaries; consider service extraction only when there is a demonstrated operational need.

## 3. MVP scope and exclusions

### 3.1 MVP launch scope

- Responsive web experience for visitors, job seekers, employers, and administrators.
- Email/password registration and sign-in, email verification, Google sign-in, password recovery, session refresh, and logout.
- One public role per account in the MVP: job seeker or employer. Role selection is fixed at registration.
- Minimum job seeker and employer profiles, profile completion, and private-by-default contact controls.
- Employer verification submission with private evidence handling, review, feedback, and resubmission.
- Employer job creation, editing, publication, pause, close/fill, and expiry behavior, gated by verification.
- Public job search and details, with keyword, category, location, employment type, salary where available, sorting, and pagination.
- Save/unsave jobs; submit applications; prevent duplicates; withdraw when allowed; view application history.
- Employer applicant list and permitted application status updates with history.
- Admin verification review, job moderation, user reports, and audit records.
- In-app application notifications and essential email events, with failures visible and retry behavior defined.
- English, Hindi, and Punjabi UI; responsive internal workspaces; accessible loading, empty, error, validation, and success states.
- Production readiness sufficient for a limited Punjab pilot: monitored deployment, database backup and restore procedure, security review, and tested critical journeys.

### 3.2 Not part of the first MVP

- Native iOS or Android applications.
- Paid subscriptions, employer credits, paid placement, or payment processing.
- Payroll, attendance, employee management, or a full HRMS.
- Real-time chat, voice, or video calls.
- AI ranking, automated hiring decisions, resume parsing, or candidate scoring.
- Full offline job applications or automatic replay of offline submissions.
- Enterprise multi-tenant HR integrations.
- Radius/geospatial search, saved searches, personalized recommendations, and advanced search analytics.
- Phone OTP as a required sign-in method. Reconsider only after provider, delivery, cost, and recovery decisions are made.

## 4. Roles, identity, and access

### 4.1 Job seeker

Creates a profile, chooses skills and location, discovers public vacancies, saves jobs, applies, follows application status, controls contact visibility, and reports suspicious content.

### 4.2 Employer

Creates a business profile, submits evidence for verification, creates job drafts, publishes when verified, manages listings, reviews applicants, updates allowed application statuses, and reports platform abuse.

### 4.3 Administrator or moderator

Reviews business evidence, moderates jobs, handles submitted reports, applies authorized account restrictions, and reviews audit records. Privileged actions require explicit authorization and an audit trail.

### 4.4 Account policy

- The MVP account has one stable identity and one fixed public role selected during registration. A user cannot change or add a role through the MVP UI or API.
- Role-specific profiles remain separate from account identity. Authorization and resource ownership are enforced by the API on every protected operation.
- Google sign-in uses an existing account's role. Email matching alone must never link identities. Google linking to an existing account requires an authenticated, explicit linking flow and verified identity ownership.
- A verified user must complete the minimum profile for the selected role before using role-specific marketplace actions. Incomplete users can resume onboarding and use the authentication/session actions needed to do so.
- Current saved-jobs API code allows an incomplete profile and creates a profile when saving. This is an approved exception: saving is available to incomplete profiles, while profile completion is required for applying.
- An employer profile being complete does not mean that the employer is verified or may publish jobs.

## 5. Reconciliation of the architecture and the previous PRD

The architecture is a conceptual proposal, not proof of deployed or implemented behavior. Where the documents disagree, this revised baseline either chooses the MVP behavior or records the decision as pending. Do not implement an unresolved alternative as if it were approved.

| Topic                | Previous PRD / current code                                                                                                                                | Architecture proposal                                                                                       | Revised baseline                                                                                                                                                              | Status                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Core product problem | Product overview described a local marketplace, but did not lead with the specific discovery and fragmented hiring problem.                                | Names the difficulty of connecting local workers and small employers through informal channels.             | Use the architecture's problem statement and make the completed hiring loop the MVP outcome.                                                                                  | Newly clarified                        |
| Account roles        | One fixed role per account; registration and API enforce the choice.                                                                                       | Account may have one or more roles; identity is separate from role profiles.                                | Keep single role for MVP to match current auth, onboarding, and access behavior. Revisit multi-role only with explicit migration and authorization design.                    | Decision recorded; multi-role deferred |
| Sign-in              | Email/password and Google are the selected providers; email verification is implemented.                                                                   | Lists phone/email registration and OTP/password reset as alternatives; recommends confirming provider.      | Retain email/password and Google. Treat phone OTP as future work, not an MVP dependency. Email verification is distinct from business verification.                           | Clarified                              |
| Location             | Current profile selectors use state and city. District is not required in the current profile flow.                                                        | Recommends state, district, locality, PIN code, and optional coordinates for search.                        | Keep state/city for minimum profiles. Include district/PIN as potential job discovery filters when canonical data and product need are validated; defer radius search.        | Updated scope                          |
| Application method   | Previous PRD prioritizes in-platform applications.                                                                                                         | Mentions contact or apply and asks whether both are needed.                                                 | Use structured in-platform applications as the primary MVP path so status can be tracked. Direct contact or chat is not a substitute for application records.                 | Decision recorded                      |
| Verification         | Evidence intake, admin review, and audited short-lived reviewer download code exist; provider and browser validation remain pending.                       | Recommends private object storage, signed access, separate verification workflow, and admin decision audit. | Preserve verification as a separate employer process. Require private evidence, authorized review, reasoned rejection, and resubmission before considering the flow complete. | Partial; validation pending            |
| Job publication      | The intended policy is verified employers publish without prior job approval; admins may hide/remove content.                                              | Leaves publication policy open and suggests a policy decision.                                              | Use the already specified verified-employer gate and post-publication moderation. Admin may hide, remove, and restore only according to explicit transitions.                 | Decision recorded                      |
| Backend architecture | Modular monolith with Next.js, NestJS, PostgreSQL, Prisma, shared contracts.                                                                               | Same recommendation, plus explicit integration boundaries and optional worker/object storage.               | Keep the modular monolith. Keep web-to-API access; web must not connect directly to PostgreSQL. Add a worker only when reliable async delivery requires one.                  | Aligned                                |
| PWA                  | A launch goal, but no complete PWA implementation is present.                                                                                              | Recommends installability and safe static/read-only offline caching.                                        | Deferred for the approved web-only pilot; never queue applications offline or cache sensitive data.                                                                           | Decision recorded; PWA deferred        |
| API versioning       | Current routes are not prefixed with `/api/v1`; target route proposal was clearly marked as a proposal.                                                    | Recommends a consistent versioned REST prefix and OpenAPI.                                                  | Publish REST routes only under `/api/v1` and document the API through Swagger/OpenAPI; no unversioned compatibility layer is required during development.                     | Decision recorded                      |
| Notifications        | Authentication email, shared employer/seeker inbox/read-state API and UI, transactional outbox/retries, and terminal-failure webhook alerts exist in code. | Recommends in-app first, with email/SMS/push where justified.                                               | Configure and validate email/webhook delivery and localized stored notification content. SMS, push, and WhatsApp are future options.                                          | Partial; validation pending            |
| Data and deployment  | Prisma schema and migrations exist; target database/seed validation and production operations remain pending.                                              | Adds private file storage, CI/CD, monitoring, backups, restore, and recovery expectations.                  | Treat schema models as design support only. Validate a clean database, seed, deployment pipeline, backups, monitoring, and restore before pilot.                              | Expanded launch gate                   |

## 6. Functional requirements

Priority definitions: **P0** is required for the controlled MVP pilot; **P1** follows once the core loop is stable; **P2** is a future enhancement. Status labels describe repository evidence as of 28 November 2026: **Implemented in code**, **Partial**, **Pending**, or **Decision required**. “Implemented in code” does not mean production validated.

### 6.1 Authentication and account security

| ID      | Requirement                                                                                                 | Priority | Current status                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| AUTH-01 | A visitor can register with name, email, password, and one fixed account role.                              | P0       | Implemented in code; target environment validation pending                                 |
| AUTH-02 | A user can sign in with email/password or Google.                                                           | P0       | Implemented in code; Google configuration and end-to-end validation pending                |
| AUTH-03 | Email registrants can verify their email with an expiring, single-use token.                                | P0       | Verification and resend flows implemented in code; delivery and journey validation pending |
| AUTH-04 | A user can request and complete password reset with a single-use expiring token.                            | P0       | Implemented in code; deployment validation pending                                         |
| AUTH-05 | Sessions can refresh securely; refresh tokens are rotated, stored hashed, and revocable.                    | P0       | Implemented in code; security validation pending                                           |
| AUTH-06 | Authentication endpoints limit abuse and avoid disclosing whether an email exists.                          | P0       | Implemented in code; production security review pending                                    |
| AUTH-07 | Provider identity and password credential records are kept separate; linking is explicit and authenticated. | P0       | Implemented in code; Google linking validation pending                                     |
| AUTH-08 | Resend-verification is available with appropriate throttling and anti-abuse controls.                       | P0       | API and UI code implemented; throttling, delivery, and browser validation pending          |
| AUTH-09 | Phone OTP is supported as a login or verification channel.                                                  | P2       | Removed from MVP; provider and cost are not selected                                       |

### 6.2 Job seeker profile

| ID      | Requirement                                                                                      | Priority | Current status                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------- |
| SEEK-01 | A job seeker can save and resume an incomplete profile, then complete required fields.           | P0       | Implemented in code; end-to-end enforcement validation pending                                                        |
| SEEK-02 | Minimum profile includes name, phone, state, city, and experience level including no experience. | P0       | Implemented in code                                                                                                   |
| SEEK-03 | Profile supports experience summary, up to 50 skills, and contact visibility settings.           | P0       | Implemented in code; skill seed run still needs confirmation                                                          |
| SEEK-04 | State and city selection use searchable controls; changing state clears the selected city.       | P0       | Implemented in code                                                                                                   |
| SEEK-05 | Optional education, profile image, and detailed address can be added.                            | P1       | Education and detailed address implemented; image pending secure storage policy                                       |
| SEEK-06 | A job seeker can browse jobs without registering; authentication is required to apply.           | P0       | API and UI code present; browser validation pending                                                                   |
| SEEK-07 | A job seeker can view application history and status, and withdraw where allowed.                | P0       | APPLIED/REVIEWING withdrawal implemented with focused repository tests; test execution and browser validation pending |
| SEEK-08 | A job seeker can save and remove saved jobs.                                                     | P0       | API, contracts, saved-jobs page, and job-detail controls implemented; API/browser validation pending                  |

Contact privacy requirements:

- Seeker email and phone visibility are separate and off by default.
- A seeker's contact details are never shown on a public profile or job listing.
- When permitted, only an employer receiving that seeker's application may access the enabled contact fields.
- Enforce audience rules in API responses and authorization checks.

### 6.3 Employer profile and verification

| ID     | Requirement                                                                                                             | Priority | Current status                                                                                                          |
| ------ | ----------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| EMP-01 | An employer can save and complete a profile with business name, employer type, contact person, phone, state, and city.  | P0       | Implemented in code                                                                                                     |
| EMP-02 | Profile completion does not imply verification.                                                                         | P0       | Implemented in code; enforce on future marketplace APIs                                                                 |
| EMP-03 | An employer can upload evidence privately, submit it, replace rejected evidence, and resubmit.                          | P0       | Intake, deletion and submission code present; uploads disabled by default; storage and journey validation pending       |
| EMP-04 | Authorized admins can access submitted documents securely and approve, reject, or request more information with reason. | P0       | Review and audited download API/UI code present; provider security and browser validation pending                       |
| EMP-05 | Employer can view current verification status and reviewer feedback.                                                    | P0       | Status view implemented in code                                                                                         |
| EMP-06 | Only verified employers may publish jobs; unverified employers may create drafts.                                       | P0       | Job draft/publish API code exists; database and journey validation pending                                              |
| EMP-07 | Business name, employer type, and verification evidence changes trigger a re-review policy.                             | P1       | Verified identity edits and evidence uploads queue re-review; sensitive edits remain locked during review or suspension |
| EMP-08 | Employer email/phone are shown publicly only when their individual visibility controls permit it.                       | P0       | Visibility enforced in public API code; privacy validation pending                                                      |

Verification evidence and privacy rules:

- Employers may submit a relevant document; no single document type is mandatory. Admin reviewers assess readability, relevance, identity match where applicable, and expiry.
- The MVP does not accept Aadhaar copies (masked or unmasked), Aadhaar numbers, or biometric information as verification evidence. Use business records instead. The upload flow must warn users, require confirmation, and let them remove their own uploaded evidence before verification is complete or suspended; storage deletion must succeed before its database record is removed.
- If Aadhaar is ever considered for a later verification flow, first obtain legal/privacy approval and design it around UIDAI-compliant verification rather than treating an Aadhaar image as an ordinary business document. Define a numeric retention schedule with Indian privacy counsel; erase personal data when its purpose is no longer served unless retention is required by law.
- Use private storage, server-side authorization, limited reviewer access, and short-lived authorized delivery. Do not expose storage keys or permanent public URLs.
- Cloudinary uploads request authenticated delivery and are disabled by default until validated. An admin-only API records an access request and issues a URL intended to expire after 60 seconds for new authenticated uploads; the reviewer UI requests a download and requires explicit review confirmation before a document decision. Audit records confirm an access request, not that a file was downloaded or reviewed.
- The Aadhaar restriction relies on the user's confirmation; uploaded file contents are not automatically inspected for Aadhaar. Provider security, URL expiry, deletion, and browser behavior remain unverified. Legacy records without a verified asset ID cannot use reviewer downloads; evidence uploaded with the unsupported `access_mode` parameter must be treated as potentially exposed and reviewed, including backups.
- Rejection requires a reason. Employers must replace evidence and resubmit before a new review.

### 6.4 Job creation, publication, and moderation

| ID     | Requirement                                                                                                                                                 | Priority | Current status                                                                                                                              |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| JOB-01 | A completed employer can create and edit drafts.                                                                                                            | P0       | API and UI code implemented; database integration validation pending                                                                        |
| JOB-02 | Job listing supports title, description, category, skills, employment type, work mode, experience, salary, openings, location, and expiry where applicable. | P0       | Form and API fields implemented; public details also show supplied working hours and shift details. Database and browser validation pending |
| JOB-03 | Only verified employers can publish.                                                                                                                        | P0       | Gate exists in code; end-to-end validation pending                                                                                          |
| JOB-04 | Employer can publish and pause its own eligible job; ownership is checked by API.                                                                           | P0       | API/UI code implemented; integration validation pending                                                                                     |
| JOB-05 | Employer can close, mark filled, and manage expired jobs using explicit legal transitions.                                                                  | P0       | API/UI lifecycle, lazy expiry, audit records, and repository tests implemented; test execution/browser validation pending                   |
| JOB-06 | Public visitors can search active published jobs by keyword and available filters, sort, and paginate.                                                      | P0       | API/UI code present; pagination preserves filters in both directions, browser validation is pending                                         |
| JOB-07 | Job detail shows employer trust status, location, salary if supplied, requirements, and application action.                                                 | P0       | Detail and apply UI code present; completeness and journey validation pending                                                               |
| JOB-08 | Admin can hide/remove problematic jobs and restore hidden jobs with auditable reasons.                                                                      | P0       | Admin moderation review code exists; marketplace integration and validation pending                                                         |
| JOB-09 | Draft, paused, rejected, hidden, removed, filled, and expired jobs do not appear as active public vacancies.                                                | P0       | Public API eligibility filters present; lifecycle and integration validation pending                                                        |

Verified employers publish without prior job approval. Admin moderation is a separate post-publication control and must support the agreed hide, remove, and restore transitions. Public listing and job detail APIs must enforce eligibility on the server.

Employer-owned jobs can move from published, paused, or expired to closed or filled; both outcomes are terminal. Published and paused jobs with a reached expiry date are marked expired when the employer loads or acts on their listings. Employers may edit an expired job and publish it again only after setting a future expiry date. Each lifecycle transition is audited; expiry is materialized lazily rather than by a scheduled worker.

### 6.5 Job discovery and location

- Public job discovery is central to the product outcome and is a P0 launch dependency.
- MVP filters: keyword, state/city or supported locality, category, employment type, and salary range when data is available. Results are paginated and default to newest first unless product validation shows another useful default.
- Profile location currently uses state/city reference data. Do not imply that district, PIN-code, coordinates, or radius filters exist until they are modeled, populated, and exposed in search.
- Search results, details, and filters need explicit loading, empty, and recoverable error states.
- Preserve original job content; do not automatically translate job terms, wages, or conditions.
- P1: expand location master data to district/locality/PIN where quality and pilot needs justify it. P2: proximity search and distance sorting.

### 6.6 Applications and employer applicant management

| ID     | Requirement                                                                              | Priority | Current status                                                                                                           |
| ------ | ---------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| APP-01 | An authenticated job seeker with a complete profile can apply to an eligible active job. | P0       | API/UI code present; end-to-end validation pending                                                                       |
| APP-02 | The system prevents duplicate applications per job and seeker.                           | P0       | Unique constraint and API conflict handling present; tests pending                                                       |
| APP-03 | Application creation and initial status history are atomic.                              | P0       | Transaction code and test source present; execution pending                                                              |
| APP-04 | Job seeker can view application history and current status.                              | P0       | API/UI code present; validation pending                                                                                  |
| APP-05 | Employer can view applicants only for its own jobs.                                      | P0       | Ownership checks and UI code present; privacy tests pending                                                              |
| APP-06 | Employer can update application status through allowed server-side transitions.          | P0       | Forward-only matrix enforced in API/UI with focused repository tests; test execution and browser validation pending      |
| APP-07 | Status history records actor, old status, new status, and timestamp.                     | P0       | Persistence code present; integration validation pending                                                                 |
| APP-08 | Job seeker can withdraw only when the current application state allows it.               | P0       | APPLIED and REVIEWING are allowed in API/UI with focused repository tests; test execution and browser validation pending |
| APP-09 | Application and status events create relevant notifications.                             | P0       | Transactional outbox and inbox/read-state code present; worker and retry validation pending                              |

Initial status set: `APPLIED`, `REVIEWING`, `SHORTLISTED`, `CONTACTED`, `REJECTED`, `HIRED`, and `WITHDRAWN`. `WITHDRAWN` is terminal: a seeker cannot apply again to the same job after withdrawing. The API must reject another application for that job/seeker pair, and the unique application record remains in place. Do not add a separate `VIEWED` state unless product explicitly enables and explains view tracking. One application record per seeker/job is the rule.

The approved MVP policy permits seeker withdrawal only from `APPLIED` or `REVIEWING`. Withdrawal from `SHORTLISTED` or later must be handled outside self-service. The employer transition matrix is forward-only:
`APPLIED -> REVIEWING -> SHORTLISTED -> CONTACTED -> HIRED`, with rejection allowed from `APPLIED`, `REVIEWING`, `SHORTLISTED`, or `CONTACTED`. Rejected and hired applications are terminal.

### 6.7 Reports, moderation, and audit

- A signed-in user can submit a report on a supported job or user target, select a reason, and provide optional detail.
- Authorized admins can list and review reports, change status, take an appropriate moderation action, and record a review note.
- Every privileged review or status decision must produce an audit record with actor, target, action, time, and relevant metadata.
- Report submission API and public job/employer form code now write to the admin report queue; integration and browser validation remain pending.
- Define response targets, retention, escalation, and prohibited-content policy before pilot.

### 6.8 Notifications

- Authentication verification and password reset emails are part of the current auth slice.
- P0 marketplace notifications: employer receives new application notice; job seeker receives application status updates; users can view an in-app inbox and mark items read.
- Notification delivery should not make a successful application mutation appear to fail. Record delivery state, retry transient errors safely, and expose operational failures to monitoring.
- Application and admin mutations now enqueue notification events in their transaction. A background worker materializes inbox notifications with idempotent writes, bounded exponential retries, and a terminal failed state; implementation and retry behavior are not validated yet. Inbox/read-state API and UI code also remain unvalidated.
- The worker materializes in-app notifications and sends allowlisted critical notifications through Resend, with independent email state, stable idempotency keys, bounded retries, and terminal failure records. Supported notification types are rendered in English, Hindi, or Punjabi from structured event data at read/delivery time; unhandled types fall back to the stored English source strings.
- Terminal in-app/email failures and outbox polling failures emit a minimal HTTPS webhook alert when `NOTIFICATION_ALERT_WEBHOOK_URL` is configured; polling alerts are cooldown-limited. The JSON payload includes the failure channel, outbox ID, attempt count, error code, and timestamp, but omits recipient addresses and notification content. Configure and exercise the webhook before pilot; when unset or unavailable, failures remain visible in API error logs.
- Email supplements in-app delivery for application, employer-verification, job-moderation, and report-review updates. User email must be verified and the account active.
- Push, SMS, and WhatsApp are future options, not MVP dependencies.

### 6.9 Account deletion

- Account deletion uses **anonymization with a minimal tombstone**, not immediate hard deletion. This keeps necessary job, application, report, and audit history intact while removing the account holder's direct identifiers.
- Track a request as `REQUESTED`, then `CONFIRMED`, `PROCESSING`, and one of `COMPLETED`, `CANCELLED`, or `FAILED`. On confirmation, set the account to `DELETION_PENDING`, block further sign-in, revoke all sessions, close the employer's published, paused, and pending-review jobs, or withdraw the seeker's applications where the current state allows it. Drafts do not block deletion.
- Replace or clear direct identifiers in the account and role profiles, including name, original email, phone, avatar, address, and seeker profile details. Replace the unique email with a generated, non-routable placeholder so the original address can be used for a new account. Set account status to `DELETED`, record `deletedAt`, and remove password credentials, provider links, and unused authentication tokens.
- Set `anonymizedAt` when identifier removal completes. Keep a minimal deletion-request record; its nullable user relation uses `SET NULL` so a later permitted user-row purge does not cascade-delete the request.
- Keep only the anonymized account/profile rows and related records required to preserve application and status history, closed job records, reports, and auditability. Remove saved jobs, seeker skills/preferences, and uploaded verification files unless a documented retention reason or legal hold requires them. Retained records must not be visible in public search or user workspaces.
- Define a retention schedule by data category and purpose before launch. At the end of each approved period, irreversibly anonymize or purge records that no longer have a documented purpose or legal retention basis. Apply the same lifecycle to backups; a restore must not reintroduce already-purged identifiers.
- Record a deletion request as complete only after required job closures/application withdrawals, access revocation, identifier removal, and relevant audit events have succeeded. Make the operation failure-safe and retryable.
- Request, confirmation, cancellation, status API, and portal UI code are present. This slice only records and audits intent; it does not change account access or delete data. Validate the request flow, then implement the processor only after retention and cancellation rules are approved.
- **Decision recorded:** account deletion follows this anonymization-and-retention approach. **Still pending:** legal/privacy approval of exact retention periods, any required exceptions, and which application statuses are withdrawable.

## 7. UX, accessibility, and localization

- Mobile-first responsive layouts across public, seeker, employer, and admin pages.
- Use the available content width for internal workspaces; use the shared `FormCombobox` instead of `FormSelect` in React Hook Form forms.
- Visible labels, keyboard access, clear focus, semantic markup, touch-sized controls, useful validation, and status meaning that does not rely on color alone.
- Mark required fields with a red asterisk; explain profile-completion and conditional review requirements without blocking draft saves.
- Every data-driven screen has loading, empty, failure, success, and retry behavior as relevant.
- Use English, Hindi, and Punjabi translation resources. Review translations with fluent speakers before launch, especially safety, wages, privacy, and verification copy.
- Persist locale for the current browser with the locale cookie behavior already used by the web shell. Account-synchronized preference is not required in the MVP.
- Maintain readability for Gurmukhi and Devanagari text, including content expansion on narrow screens.
- UI enhancements already present include responsive portal layouts, collapsible icon sidebars, shared form controls and comboboxes, save-success toasts without duplicate inline success messaging, improved profile loading feedback, skills pagination/layout updates, and admin queue mobile cards. These improve the current implementation but do not complete the marketplace workflows.
- Run a WCAG 2.2 AA-informed review of core flows before pilot; conformance is not claimed until tested.

## 8. PWA and offline behavior

PWA support is deferred for the approved web-only MVP pilot. If a later release makes PWA a requirement:

- Add a manifest and validate installation on supported browsers.
- Add a service worker only for appropriate app shell/static assets and safe public read-only content.
- Do not cache sensitive profile, application, or verification data by default.
- Show a clear offline indicator and retry path.
- Never claim that an application or profile change was saved while offline. Do not queue applications for automatic replay in the MVP.

## 9. Architecture and technical constraints

### 9.1 Baseline architecture

- Next.js with TypeScript for public web, authentication, and role workspaces.
- NestJS REST API as the sole owner of business rules, authorization, and database access.
- PostgreSQL as the system of record; Prisma for schema, migrations, and typed data access.
- Shared contracts/validation packages for frontend and API boundaries.
- Modular monolith for the initial release. Do not introduce microservices without a concrete scaling or team-ownership need.
- Private object storage for verification evidence; Cloudinary remains intended but must be configured and security-validated.
- Add asynchronous workers/queues when retries or processing should not block API responses.

### 9.2 API contract

- The initial `/api/v1` route baseline is implemented without unversioned aliases. Runtime validation is pending.
- Swagger UI and its JSON document are registered under `/api/v1/docs` and `/api/v1/docs-json`. Controller documentation uses shared Zod contracts for request bodies, query parameters, and success responses, with tags and bearer authentication on protected routes.
- Add common error response descriptions and operation-level summaries, then validate the generated document in a dependency-ready environment.
- Validate inputs at API boundaries, return consistent errors, paginate list endpoints, and enforce role plus resource ownership.
- The browser must never connect directly to PostgreSQL or Prisma.

### 9.3 Operational requirements

- Separate development, staging, and production configuration; keep secrets out of source control.
- CI should run formatting/lint, type checks, tests, and builds before deployment.
- Use HTTPS, restricted database networking, protected private storage, application logs, error tracking, health checks, and uptime monitoring.
- Configure automated database backups and verify restoration. Define recovery objectives with the product owner.
- Set measurable page/API performance and availability targets after baseline testing; do not claim a service level before it is measured.

## 10. Current implementation status

Status updated against repository code and the current working tree on 30 November 2026. This is a code review snapshot, not a production-readiness assertion. The recent application, saved-jobs, verification reviewer, notification outbox, and account-deletion request changes have not been built, type-checked, or tested in this environment.

| Capability              | Current implementation                                                                                                                                                                                                      | Remaining work / qualification                                                                                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Engineering foundation  | Turborepo, Next.js web, NestJS API, shared contracts, Prisma schema/migrations, env validation, API health endpoint.                                                                                                        | Clean environment, CI/deployment pipeline, target DB migration/seed validation, monitoring, backups, production setup.                                                                                         |
| Authentication          | Email/password register/login, email verification and resend flow, password recovery, refresh/logout, Google OAuth flow and provider linking code.                                                                          | Google credentials/environment, resend-verification throttling and delivery validation; end-to-end/security review.                                                                                            |
| Role policy             | Registration and current account model support one fixed role.                                                                                                                                                              | Keep aligned across future APIs; multi-role architecture option is deferred.                                                                                                                                   |
| Job seeker profile      | Draft save/completion, state/city comboboxes, paginated searchable skills, contact settings, optional education/address, workspace overview, loading/error UX.                                                              | Confirm master data seeded; profile-image storage awaits policy approval; verify completion gates and marketplace journeys.                                                                                    |
| Employer profile        | Draft save/completion, contact settings, verification status/feedback, evidence confirmation, owner deletion, re-review rules, and upload/submission code.                                                                  | Uploads disabled by default; configure and validate private storage, deletion and resubmission; run end-to-end tests.                                                                                          |
| Employer job management | Draft/create/edit and publish/pause/close/fill API/UI; verified-employer publication gate; category/skill lookup and form fields are implemented.                                                                           | Confirm persistence against target DB; validate lifecycle and category/skill selection in the browser.                                                                                                         |
| Public discovery        | Public active-job listing, category, detail and filter API/UI code; employer contact visibility enforced by API; pagination retains all active filters.                                                                     | Validate details, error/retry states, privacy, accessibility and browser journeys.                                                                                                                             |
| Applications            | Seeker apply/history/withdraw and employer applicant/status API/UI; confirmed withdrawal and forward-only status rules enforced with focused repository tests.                                                              | Execute API tests and browser journeys, including duplicate prevention and contact privacy.                                                                                                                    |
| Saved jobs              | Authenticated save, list, saved-state and unsave API/contracts; seeker saved-jobs page and public job-detail save/remove control are implemented.                                                                           | Validate API and browser journeys, including saving from an incomplete profile and handling unavailable jobs.                                                                                                  |
| Admin                   | Dashboard, employer verification review and audited reviewer download API/UI, job moderation, report review, audit log APIs and UI.                                                                                         | Report submission intake; validate reviewer access and provider security, admin authorization, and complete workflows in a target-like environment.                                                            |
| Account deletion        | Schema and authenticated request/confirm/cancel API plus seeker/employer portal UI track the request lifecycle and audit changes.                                                                                           | Validate the flow; implement the deletion worker, status/session changes, anonymization, retained-history behavior, approved retention schedule, and backup purge.                                             |
| API versioning/OpenAPI  | API bootstrap applies `/api/v1` as the only route prefix and publishes Swagger UI/JSON; operations receive summaries and common error response descriptions centrally.                                                      | Validate generated OpenAPI and versioned routes at runtime; shared contracts document inputs, query parameters, and success responses.                                                                         |
| Categories and skills   | Expanded seed files and idempotent seed logic; skills lookup API/UI.                                                                                                                                                        | Prior seed command failed while deserializing a `void` advisory-lock result. Query was changed to return text, but successful seed against the intended DB is unconfirmed.                                     |
| Notifications           | Authentication mail, localized supported-event copy for English/Hindi/Punjabi inbox and critical emails, independent delivery retries, HTTPS alerts on terminal delivery/poll failures, and shared inbox/read-state API/UI. | Configure and test `NOTIFICATION_ALERT_WEBHOOK_URL`; validate outbox processing, Resend delivery/retries, translation quality and fallback behavior, and inbox journeys. Stored source strings remain English. |
| Localization and UI     | English, Hindi, Punjabi resources for discovery, application, saved-job, and verification document type/status controls; file selection has a visible label.                                                                | Audit remaining hardcoded notification text, language quality, accessibility, and mobile layouts.                                                                                                              |
| PWA                     | No installable/offline completion confirmed.                                                                                                                                                                                | Manifest, service worker, safe caching, offline indicator, install validation.                                                                                                                                 |
| Marketplace loop        | Public discovery, saved jobs, application and employer-review code is present.                                                                                                                                              | P0 launch blocker: validate the full loop in a deployment-like environment.                                                                                                                                    |
| Launch readiness        | Automated tests exist in repository.                                                                                                                                                                                        | Execute critical API/E2E checks against configured services; security/privacy review, deployment, restore test, support/moderation readiness, Punjab pilot.                                                    |

Prisma models for jobs, applications, saved jobs, notifications, reports, and other entities do not prove that their user-facing journeys are available. Similarly, an admin review screen does not prove that users can submit the item being reviewed.

### 10.1 Employer verification: implemented and pending

**Implemented in code (not yet validated end to end):**

- Employers see localized evidence-policy warnings, confirm the no-Aadhaar policy before upload, submit evidence for review, view feedback, and can request removal of their own evidence in eligible states. Storage deletion is attempted before the database record is removed; failures are surfaced.
- Uploads request Cloudinary authenticated delivery and verify returned identifiers and delivery/resource types. The upload path is disabled unless `CLOUDINARY_VERIFICATION_UPLOADS_ENABLED=true`; PDF and image files use the corresponding provider resource types.
- The admin-only document-access endpoint checks that the document belongs to the submitted employer record, records an access request, and returns a download URL intended to expire after 60 seconds. Responses use `no-store`; records without a verified asset ID are rejected.
- The reviewer screen requests downloads and displays failures, including blocked pop-ups. The reviewer must explicitly confirm external review before approving or rejecting a document; requesting a download does not automatically confirm review. API and web test source exists.

**Pending before real evidence or pilot use:**

- Apply the asset-ID migration and regenerate Prisma Client on the target-like test machine; run the relevant API and web tests, type checks, builds, and full browser/API review and resubmission journeys.
- In a disposable environment using synthetic files, validate image and PDF upload/download, authorization and ownership, unsigned-access denial, actual URL expiry, blocked pop-ups, provider failures, deletion, and audit behavior. Confirm Cloudinary backup and CDN invalidation behavior; do not enable real uploads until provider checks and the end-to-end privacy review succeed.
- Review and remediate potentially exposed legacy uploads and backups. Determine how legacy records will be replaced or otherwise handled; records without verified asset IDs cannot use the new download endpoint.
- Obtain Indian privacy-counsel approval for numeric retention periods and legal exceptions; define secure handling and removal of local reviewer downloads. The no-Aadhaar confirmation is not automatic content detection.

### 10.2 Remaining MVP priorities

- **Core marketplace:** validate job category/skill selection and close/fill/expiry lifecycle in the browser, preserve search filters across pages, and validate saved jobs and discovery through employer review.
- **Safety and communication:** validate report submission/admin review, notification outbox retries, and inbox/read state; add operational alerting; confirm moderation, application-transition, and withdrawal policies.
- **Account and operations:** validate account-deletion request/confirm/cancel, then implement its processor and retention/backup lifecycle after policy approval; validate migrations and master-data seeding, authentication, deployment, monitoring, backup restoration, accessibility, localization, and security before pilot.
- **PWA:** implement and validate installability and safe offline behavior if the product owner retains it as a launch requirement.

## 11. Change record from the previous PRD

### 11.1 Newly added

- A direct problem statement centered on the fragmented local hiring loop.
- A measurable product outcome: complete a trustworthy discovery, application, and employer-review loop in a Punjab pilot.
- A reconciliation table showing conflicts between the PRD, architecture proposal, and repository behavior.
- A consistent status vocabulary separating code presence from end-to-end and production validation.
- Explicit recognition that report review is not report intake and that data models are not user journeys.
- Operational launch gates for seed/migration validation, private evidence, monitoring, backup restoration, and a controlled pilot.
- An account-deletion policy that preserves only anonymized history under an approved retention schedule.
- A dependency-based implementation order prioritizing marketplace transactions over advanced capabilities.

### 11.2 Updated

- The product overview now leads with local discovery and hiring friction rather than describing a broad feature set first.
- Location scope now distinguishes current state/city profile selection from future district, PIN, and proximity search.
- The architecture's multi-role account proposal is reconciled with the current single-role implementation. Single role remains the MVP; multi-role is deferred pending explicit approval and migration design.
- Authentication alternatives are narrowed to the implemented MVP decision: email/password and Google. Phone OTP is no longer implied as launch scope.
- Withdrawal is final for a given job: the seeker cannot reapply after withdrawing. The existing one-record-per-job/seeker schema rule remains the MVP behavior.
- Account deletion anonymizes the account and retains only necessary history under a purpose-based schedule; immediate hard deletion is not the product behavior.
- In-platform applications are the primary MVP application method so the product can preserve status and history.
- Verified-employer publication and post-publication job moderation are stated as selected behavior rather than open architecture questions.
- PWA, versioned API, object storage, and notification channels are described as planned or pending wherever implementation is not confirmed.

### 11.3 Removed or superseded from MVP scope

- Phone OTP as a presumed MVP dependency; it is deferred until provider, delivery, cost, and recovery decisions are made.
- District/PIN/coordinate/radius search as a claim about the current profile or search implementation; state/city remains the current profile minimum, and expanded location search is staged.
- Any implication that the architecture's illustrative `/api/v1` endpoints are live routes.
- Any implication that admin report review means users can submit reports.
- Any implication that a schema model, seeded-data file, UI screen, or API slice alone makes a full feature complete.
- Fully offline application submission; applications remain online-only in the MVP.

No implemented feature was deleted from the repository by this PRD. “Removed” above means removed from the MVP requirement or corrected as an unsupported completion claim.

### 11.4 Completed in code as of this review

- Authentication and account recovery foundations for email/password, email verification, Google OAuth, sessions, and provider linking.
- Job seeker and employer profile draft/completion flows and contact visibility controls.
- State/city searchable selectors and skill search/pagination UI.
- Employer job draft management and publish/pause UI/API code with verification gating.
- Admin dashboard and review surfaces for verification, jobs, reports, and audit records.
- Responsive workspaces, collapsible icon sidebars, shared form controls, success toasts, and translated interfaces.
- Employer evidence upload/submission, policy confirmation, owner deletion, authenticated-upload and audited reviewer-download API/UI code; public discovery and application/review API and UI code.
- Saved-jobs API and contracts only; the user-facing saved-jobs journey is not yet implemented.

Completion is limited to the code slices listed. Target database validation, external provider configuration, and end-to-end journeys remain pending where stated in Section 10.

## 12. Pending decisions and risks

| Decision / risk                          | Why it matters                                                                               | Required resolution                                                                                                                                                       |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Verification evidence policy and privacy | Business evidence can contain personal information, and Aadhaar is not accepted for the MVP. | Destructive account-deletion processing and real verification-evidence uploads remain deferred until written Indian privacy-counsel approval is obtained.                 |
| Private file delivery                    | Legacy uploads may not be private; short-lived download URLs are bearer credentials.         | Keep production uploads disabled. Complete synthetic Cloudinary testing, legacy backup review, authenticated delivery, expiry, deletion, audit, and migration validation. |
| Pilot operations ownership               | Abuse and support queues require clear accountability.                                       | Name the pilot operations lead, employer-support lead, and technical on-call owner before launch.                                                                         |
| Location source                          | Search quality depends on complete canonical data.                                           | Seed and validate Punjab state/city coverage now; district/PIN expansion remains out of the pilot scope.                                                                  |
| Master data                              | Skills UI depends on populated rows.                                                         | Apply migrations and successfully run the idempotent category/skill seed against a clean target-like database.                                                            |
| Provider and credential operations       | Resend delivery and Google OAuth require environment-specific setup.                         | Configure and validate provider credentials, callbacks, failure recovery, retries, monitoring, and operational alerts before pilot.                                       |

### 12.1 Confirmed implementation decisions

The following decisions are approved implementation baselines for the controlled MVP pilot:

| Area                     | Approved solution                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Application withdrawal   | A seeker may withdraw from `APPLIED` or `REVIEWING`. Withdrawal from `SHORTLISTED`, `CONTACTED`, `REJECTED`, or `HIRED` requires an employer/support intervention and is not a seeker self-service action. `WITHDRAWN` is terminal and the seeker cannot reapply to the same job.                                                                                                               |
| Application transitions  | Use a forward-only employer matrix: `APPLIED -> REVIEWING -> SHORTLISTED -> CONTACTED -> HIRED`, with `APPLIED`, `REVIEWING`, `SHORTLISTED`, and `CONTACTED` permitted to transition to `REJECTED`. No transition may leave `REJECTED` or `HIRED`.                                                                                                                                              |
| Moderation               | Admins may hide, remove, and restore jobs or supported user targets. Each action requires a reason and audit record. Restore returns the target to its prior eligible state. Reports support jobs and users; appeals and automated multi-strike enforcement are deferred unless pilot evidence requires them.                                                                                   |
| Retention                | Pending Indian privacy-counsel approval, verification evidence is retained for 90 days after final review with approved legal holds; application/status history and report/audit history are retained for 7 years; backup deletion replay protection expires within 30 days and must not restore purged identifiers. These periods are provisional implementation parameters, not legal advice. |
| API versioning           | Publish REST routes only under `/api/v1`; no unversioned compatibility layer is required during development. Document the contract through Swagger/OpenAPI.                                                                                                                                                                                                                                     |
| Pilot location           | The MVP search scope is canonical state/city data for Punjab. District, PIN-code, coordinate, radius, and distance filtering are not pilot dependencies.                                                                                                                                                                                                                                        |
| Categories and skills    | Category and skill catalogs use idempotent, versioned seed/migration data. A clean target-like database must complete the seed successfully before launch.                                                                                                                                                                                                                                      |
| Saved jobs               | Saving a job is available to incomplete profiles. Profile completion is required only for application submission.                                                                                                                                                                                                                                                                               |
| PWA                      | The approved initial pilot is web-only. Installability, service-worker offline behavior, and PWA launch claims are deferred.                                                                                                                                                                                                                                                                    |
| Google identity          | Google sign-in is supported. Linking requires an authenticated session and explicit confirmation. The account role remains fixed, and an already-linked Google identity returns a collision error rather than taking over another account.                                                                                                                                                      |
| Email delivery           | Use Resend as the managed transactional email provider, with delivery state, bounded transient retries, monitoring, and alerts. A failed email delivery must not change or roll back a successful application or account mutation.                                                                                                                                                              |
| Moderation operations    | The policy prohibits fraud, harassment, illegal work, discriminatory terms, and unsafe jobs. First review is targeted within 1 business day and resolution within 3 business days. Every hide, remove, and restore action requires a reason and audit record.                                                                                                                                   |
| Pilot supply             | Start with 5–10 verified employers, 15 active roles, and 50 invited seekers; expand only after the core journeys and support operations are stable.                                                                                                                                                                                                                                             |
| Recovery objectives      | Pilot targets are 99.5% availability, a 24-hour recovery point objective, and a 4-hour recovery time objective. A restore test is required before launch.                                                                                                                                                                                                                                       |
| Pilot success thresholds | Registration-to-completed-profile ≥70%; search-to-application ≥5%; median application review ≤48 hours; ≥80% of applications receive a status update; median report/moderation resolution ≤3 business days; critical API error rate <1%; and ≥95% success for core journeys.                                                                                                                    |

## 13. Implementation roadmap

The sequence below prioritizes the actual product problem. Complete each stage as a working vertical slice; do not count isolated screens or schema changes as completion.

### Stage 0: Confirm baseline and decisions

- Confirm migration status and schema alignment against the intended development database.
- Run category/skill master-data seed successfully and record the environment used.
- Keep destructive account-deletion processing and real evidence uploads deferred until written privacy-counsel approval of the provisional evidence/account retention schedule in Section 12.1 is obtained. Use synthetic Cloudinary evidence for staged testing. Aadhaar evidence is excluded from the MVP.
- Implement the `/api/v1` route baseline and publish the Swagger/OpenAPI contract before external clients depend on it.
- Implement the confirmed application transitions, withdrawal policy, moderation transitions, and saved-job profile policy in server-side code and tests.
- Configure the named pilot operations, support, and technical on-call roles.

### Stage 1: Finish employer verification intake

- Evidence upload/submission and private-storage integration are present in code; configure and validate the provider.
- Reviewer download API/UI code is present; validate secure authorized access, provider behavior, and replacement/resubmission before enabling real uploads.
- Validate the admin queue, approval/rejection feedback, audit records, and publication gating through browser and API journeys.

### Stage 2: Build public job discovery

- Category/skill lookup and employer form fields are implemented; validate them and complete the remaining job lifecycle operations.
- Public active-job listing, detail and filter API/UI code is present; preserve filters when paging and complete error/retry states.
- Validate eligibility filtering, visitor browsing and employer-owned job management.

### Stage 3: Build applications and saved jobs

- Application, history, withdrawal and employer review code is present; implement and test the confirmed transition and withdrawal rules.
- Saved-job save/list/state/unsave API and contracts, the seeker saved-jobs page, and the public job-detail save/remove control are present; validate the profile-completion exception and browser journey.
- Run focused API tests and add/run end-to-end tests for the core hiring loop and contact privacy.

### Stage 4: Complete reporting and user notifications

- Validate user report submission and its integration with admin review.
- Application notification outbox, in-app and critical-email retry workers, and inbox/read-state code are present; validate delivery and configure the terminal-failure webhook alerts.
- Exercise alert delivery and cooldown behavior against the pilot monitoring receiver.

### Stage 5: Prepare and run the Punjab pilot

- Validate authentication, authorization, privacy, moderation, and deletion behavior.
- Complete migration/seed checks, CI, security review, backup restoration, monitoring, and deployment rollback procedures.
- Complete accessibility, language quality, and mobile usability reviews.
- Recruit pilot employers/listings and a small seeker cohort, measure outcomes, and resolve issues before wider promotion.
- Complete PWA installability/offline behavior before claiming the PWA launch requirement is met.

## 14. Success measures

The controlled pilot uses the following approved thresholds:

- Registration-to-completed-profile: at least 70%.
- Search-to-application: at least 5%.
- Median application review: no more than 48 hours.
- Status updates: at least 80% of applications receive an employer status update.
- Report and moderation resolution: median no more than 3 business days.
- Critical API error rate: less than 1%.
- Core journey success: at least 95%.

| Outcome        | Measure                                                                                                               |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| Local supply   | Active jobs and verified employers in the pilot geography                                                             |
| Seeker value   | Search-to-job-detail rate; job-detail-to-application rate                                                             |
| Employer value | Applications per active job; time from publication to first eligible application                                      |
| Hiring loop    | Share of applications receiving an employer status update; time to first review                                       |
| Trust          | Reports per 100 active jobs; median moderation resolution time; verification turnaround                               |
| Reliability    | Availability, API error rate, and completion rate for registration, profile completion, posting, search, and applying |
| Inclusion      | Completion and error rates by locale and device class, where measurement is privacy-safe                              |

Collect only data needed for product decisions. Avoid exposing sensitive applicant or identity information in analytics.

## 15. MVP acceptance criteria

The controlled MVP pilot may begin only when all P0 journeys below work end to end in a deployment-like environment:

- [ ] A job seeker can register, verify email, complete a minimum profile, browse/search jobs, save a job, apply once, view status, and withdraw when allowed.
- [ ] An employer can register, complete a profile, submit private evidence, receive an admin decision, and resubmit after rejection.
- [ ] Only verified employers can publish; authorized employers can manage their own listings and review applicants.
- [ ] Job seekers can search public active jobs and see accurate employer, location, salary, and requirements information.
- [ ] Application transitions and ownership are enforced in the API, with complete history and relevant notifications.
- [ ] Reports can be submitted by users and reviewed by admins; privileged actions are audited.
- [ ] Contact visibility defaults to private and follows the audience rules in Section 6.2.
- [ ] Account deletion revokes access, anonymizes direct identifiers, preserves only approved history, and follows the approved retention and backup-expiry schedule.
- [ ] English, Hindi, and Punjabi are usable on supported phone and desktop layouts, with translation and accessibility review completed.
- [ ] Database migrations and master-data seeding succeed on a clean target-like database.
- [ ] Critical API and browser tests pass; no known critical/high security defects remain.
- [ ] Production secrets, monitoring, backups, and restore/rollback procedures are verified.
- [ ] Support and moderation owners are ready, and a limited Punjab pilot cohort is identified.

The PWA install/offline requirement must be completed before describing the launch as a PWA release. It need not delay an explicitly approved web-only pilot if the product owner revises that launch commitment.

## 16. Future enhancements

Consider these after the core marketplace loop is stable and pilot data supports them:

- Multi-role accounts with role switching. Requires account, onboarding, authorization, and migration design; not just a UI toggle.
- District/locality/PIN normalization, radius search, distance sort, saved searches, and job alerts.
- PWA push notifications and safe offline access to public read-only content.
- Optional resumes, profile images, and richer seeker profiles with secure storage.
- Multiple employer staff accounts and hiring analytics.
- Promoted listings or subscriptions after validating trust, supply, and willingness to pay. Core discovery should remain useful and fair.
- Search ranking, recommendations, typo tolerance, and fraud detection only when evidence justifies the complexity.
- SMS or WhatsApp notifications only after consent, provider, cost, and abuse controls are defined.

## 17. Source and status notes

- The high-level architecture is an initial conceptual proposal dated 27 November 2026 and marked for review and requirements validation. Its technology and workflow tables are inputs to this PRD, not proof of current implementation.
- This revised PRD is the product baseline. The previous PRD remains available in Git history as a historical reference.
- Repository implementation status was updated on 28 November 2026. Code presence does not establish successful deployment, database execution, or end-to-end product readiness.
- Do not treat illustrative routes, proposed metrics, future enhancements, or architecture diagrams as approved production behavior unless this PRD or a later decision record confirms them.
