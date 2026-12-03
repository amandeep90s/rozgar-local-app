# RozgarLocal

RozgarLocal is a work-in-progress local employment platform. The repository
contains a Next.js web app, a NestJS API, shared contracts and a Prisma
database package. Email/password registration, verification, sign-in, session
management and password recovery are implemented but require deployment
configuration and end-to-end testing. Google signup/sign-in and authenticated
provider linking are implemented in code and also require configuration and
end-to-end testing. Marketplace workflows are implemented in code but still
require end-to-end validation.

## Prerequisites

- Node.js 24 or newer
- pnpm 12.23.0 (the version specified in `package.json`)
- PostgreSQL only when working on database migrations or database features

## Getting started

```sh
pnpm install
pnpm dev
```

Open `http://localhost:3000`. The home page checks the API at
`http://127.0.0.1:3001/health`. This is a process liveness check, not a
database readiness check. The API also retains its starter `GET /` route.

The web app supports English, Punjabi, and Hindi using `next-intl`. Selecting a
language from the header menu applies it immediately and stores the choice in
a browser cookie (English is the default); URLs do not change and preferences
are not yet synced to accounts. Without JavaScript, the header offers language
buttons instead.
Translations live in `apps/web/messages`.

The API reads `PORT` from the process environment or the root `.env` file
and defaults to `3001`. For the web app, set `API_BASE_URL` in the process
environment or `apps/web/.env.local` when the API is on another HTTP(S)
origin. The default is `http://127.0.0.1:3001`. The web app calls this
address server-side; it must be reachable from the web server.

The shared contracts and database packages are built before application
development, builds, and checks. The database package generates Prisma Client
as part of its build. Restart `pnpm dev` after changing a shared contract.

## Demo data

Use a **disposable development database**, never production or a database with
real users. Apply the database migrations, install the workspace dependencies,
and set `DATABASE_URL`, `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`,
`SEED_EMPLOYER_EMAIL` / `SEED_EMPLOYER_PASSWORD`, and
`SEED_JOB_SEEKER_EMAIL` / `SEED_JOB_SEEKER_PASSWORD` in the root `.env` or
process environment. Use dedicated demo email addresses and passwords.

On Windows, build the shared packages and seed master data before the demo
records. For fresh-database setup, see the [demo seeding guide](docs/demo-seeding.md).

```powershell
npm --prefix packages\contracts run build
npm --prefix packages\db run build
npm --prefix packages\db run db:seed
npm --prefix apps\api run seed:demo-data
```

The script creates three configured accounts plus a review-stage employer and a
second seeker. The additional accounts use plus-address email aliases and
their corresponding configured account's password. Emails are normalized to
match login. Completed seekers receive fictional phone numbers; set
`SEED_JOB_SEEKER_PHONE` and `SEED_SECOND_JOB_SEEKER_PHONE` if those numbers
are already used.

The verified employer has published, paused, expired and legacy moderation
fixtures. The primary seeker has shortlisted and reviewing applications and a
saved job; two published jobs have no seeded applications so either seeker can
test applying. The second seeker has an applied application, and the admin
can review seeded reports and employer verification status. No verification
files or storage assets are created; document upload/download requires the
separately approved and configured private-storage setup.

The script refuses to alter existing email accounts by default. To rerun it,
set `SEED_DEMO_ALLOW_EXISTING_USERS=true` **only after confirming every
configured and derived address belongs to a dedicated demo account**. It
resets their passwords, account/profile details, seeded jobs, saved-job,
notification and report fixtures; existing applications and their histories
are preserved. It refuses incompatible roles, inactive/deleted accounts and
case-variant email collisions. Use a fresh disposable database when a clean
application history is needed. The master-data command also updates category
and skill names.

Authentication requires a migrated database and `DATABASE_URL`, `WEB_BASE_URL`,
`AUTH_MAIL_FROM`, `RESEND_API_KEY`, `AUTH_JWT_SECRET` and `AUTH_PROXY_SECRET` in
the API environment. Set the same `AUTH_PROXY_SECRET` in the web server
environment (for local development, `apps/web/.env.local`). Each secret must
be independently generated using a cryptographically secure random generator
and contain at least 32 UTF-8 bytes. Never commit secrets. Use HTTPS for the
public web origin and the API connection outside localhost, and a verified
Resend sender.

For Google sign-in, create a Google OAuth **web application** client and
register the exact callback `https://YOUR-WEB-ORIGIN/auth/google/callback`
(locally `http://localhost:3000/auth/google/callback`). Set
`GOOGLE_CLIENT_ID` and `GOOGLE_CALLBACK_URL` to the same values in both API
and web environments, and `GOOGLE_CLIENT_SECRET` in the API environment only.
Set `WEB_BASE_URL` in the web environment to the same public origin used by
the callback. The callback must be on that origin and HTTPS in production.
Configure the Google consent screen and test users as needed. Do not commit
the client secret.

The web server initiates OAuth with state, nonce, and PKCE, and the API checks
the Google token and verified email. Signup creates a job seeker or employer
with the selected role; sign-in never changes the role. Google cannot implicitly
take over an existing email account: first sign in using the existing method,
then link a Google account with the same verified email from role settings.
Google-only accounts sign in through Google; public Google login cannot access
admin accounts. Google credentials, scopes, account linking, protected
callbacks, and session behavior require end-to-end verification in the target
environment before launch.

The web server stores access and rotating refresh tokens in HttpOnly,
SameSite=Lax cookies (Secure in production). It uses Next.js server actions'
origin/host CSRF checks; configure the reverse proxy to overwrite the Host and
forwarded host headers correctly. Session refresh is coordinated across tabs
using Web Locks. Browsers without Web Locks cannot automatically resume an
expired access session and must sign in again.

Production requires exactly one trusted reverse proxy in front of Next.js. It
must overwrite `X-Forwarded-For` with exactly one validated client IP and
remove client-supplied forwarding headers; block direct access to Next.js.
The web server signs the IP with `AUTH_PROXY_SECRET` for the API, which uses
Nest's throttler for global and endpoint-level per-IP limits (`THROTTLE_LIMIT`
and `THROTTLE_TTL` set the global limit), tighter per-route limits, and a
separate hashed account bucket for registration, login and password reset
requests. The throttler's default storage is per-process; configure shared
storage before running multiple API replicas. Keep the API private or ensure its
direct clients' socket IPs are reliable, synchronize server clocks, and add
edge-level abuse protection. Do not share the proxy secret with clients.
Verification, reset and session records need a separately scheduled retention
policy.
Keep consumed refresh tokens until their session expires so replay detection
continues to work.
Protect token-bearing URLs from access logs and analytics. Email delivery is
synchronous and failed deliveries must be retried by the user. Review and test
the complete deployment and authentication flows before exposing them.

The lockfile needs to be refreshed after the dependency changes on a machine
where installation is permitted; frozen installation will fail until then.
When running API commands directly, build `@repo/contracts` and `@repo/db`
first. Turbo's current strict environment configuration does not pass
`WEB_BASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`,
`AUTH_MAIL_FROM`, `RESEND_API_KEY`, `AUTH_JWT_SECRET`, or
`AUTH_PROXY_SECRET` from the process
environment; use the root `.env` for development or launch the built API
directly with these environment variables until Turbo is configured for them.

## Checks

```sh
pnpm lint
pnpm check-types
pnpm test
pnpm --filter api test:e2e
pnpm build
pnpm --filter web exec playwright install chromium
pnpm --filter web test:e2e
```

The web end-to-end test starts both apps on ports 3000 and 3001. Stop other
services on those ports first; in local runs Playwright can reuse already
running servers. To use an existing local Chromium or Chrome installation
instead of downloading Playwright's browser, set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable path. CI runs these
checks without a database.

## Database

Copy `.env.example` to `.env` and set `DATABASE_URL` when using PostgreSQL.
Do not commit credentials. Prisma configuration, schema and migrations live
in `packages/db`. Once a PostgreSQL instance is available:

```sh
pnpm db:generate
pnpm db:migrate
```

`db:migrate` is the interactive development migration command. Review the
migrations and use Prisma's `migrate deploy` for deployment. Master-data
seeders in [packages/db/prisma/seeds](packages/db/prisma/seeds) populate job
categories and skills. Locations are not seeded; profile selectors use
server-side `country-state-city`. After dependencies are available and
migrations are applied, run from the repository root. The seed command
generates the Prisma client before seeding:

```sh
npm --prefix packages/db run db:seed
```

Prisma's `db seed` command also uses this seed entry point. Seeders run in
one transaction and may be rerun: existing IDs, inactive flags, descriptions,
and category parent relationships are preserved; seed names and category
sort order are refreshed. No records are deleted and no user accounts,
jobs, applications, or verification documents are created. Confirm
`DATABASE_URL` targets the intended database before running the seed.

The current `db:test` script writes a demo user and should only be used with a
disposable development database.

### Employer verification evidence

Evidence uploads are disabled by default. The former Cloudinary `access_mode`
parameter is no longer supported: treat any previously uploaded verification
evidence as potentially exposed, restrict access to the Cloudinary environment,
and review and remediate existing assets and backups before accepting real data.
Legacy records have no verified asset ID and cannot use the new reviewer access
endpoint.
The employer verification page reads the upload flag from the API and hides the
upload form when disabled. The API independently enforces the flag.

The new storage code requests Cloudinary `authenticated` delivery and records
the asset ID for admin-only, audited, 60-second download URLs. Admin reviewers
can request a download from the verification screen; they must independently
confirm they reviewed the document before making a document decision. Downloads
may require pop-ups to be allowed and leave a local copy on the reviewer's device;
use an approved secure process and remove local copies when no longer needed.
Apply the migration and regenerate Prisma Client. In a disposable environment, set
`CLOUDINARY_VERIFICATION_UPLOADS_ENABLED=true` and test with synthetic files:
image and PDF uploads and reviewer downloads, unsigned access denial, expiry,
authorization, blocked pop-ups, deletion, and provider failure/retry behavior.
Do not enable real uploads until these
checks and the end-to-end privacy review succeed. A signed URL is a bearer
credential until it expires; do not log, share, or cache it. Verify Cloudinary's
backup and CDN invalidation policies separately. When an upload outcome or
cleanup cannot be confirmed, inspect the reported storage ID and remediate it.

For isolated testing on another machine, set both flags in that machine's
repository-root `.env` and restart the API:

```dotenv
CLOUDINARY_VERIFICATION_UPLOADS_ENABLED=true
ADMIN_USER_SUSPENSION_ENABLED=true
```

Configure the test Cloudinary credentials in the same `.env`. Use only a
disposable database, a separate Cloudinary environment, and synthetic files
and test accounts. Keep both flags `false` outside the test environment until
the required validation and privacy approvals are complete.

On the validation machine, use a disposable database, separate Cloudinary
environment, test accounts, and synthetic files only. Keep the flag disabled
outside that environment until approval. Record results for:

- Disabled uploads: the API rejects the upload and creates no provider asset.
- Enabled uploads: upload an image and a PDF, submit for review, access them as
  an admin, and confirm non-admin and wrong-employer access is denied.
- Download security: verify unsigned access is denied and the signed URL stops
  working after its advertised expiry; check audit records and blocked pop-ups.
- Lifecycle: remove eligible evidence, verify provider deletion, exercise
  rejected-evidence replacement and resubmission, and check error handling
  during provider failures. Remove synthetic downloads and assets afterwards.
- Privacy: document retention, backup and restore behavior, legacy-asset
  remediation, and written approval before enabling real uploads.

See the [revised PRD](docs/RozgarLocal-PRD-Revised.md) and
[database reference](docs/database/tables/README.md) for the intended product
and data model.
