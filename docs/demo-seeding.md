# Seeding a fresh development database

Use a disposable PostgreSQL database, never production or a database containing
real users. Start PostgreSQL, create an empty database, and install the project
workspace dependencies before running these commands. Run them from the
repository root in PowerShell.

If a root `.env` file does not already exist, create it:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set `DATABASE_URL` to the disposable database. Configure
dedicated demo account credentials, replacing the example values:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=replace-with-a-demo-password
SEED_EMPLOYER_EMAIL=employer@example.com
SEED_EMPLOYER_PASSWORD=replace-with-a-demo-password
SEED_JOB_SEEKER_EMAIL=seeker@example.com
SEED_JOB_SEEKER_PASSWORD=replace-with-a-demo-password
```

Do not commit credentials. Apply the migrations, build the shared packages, and
seed master data before the demo records:

```powershell
npm --prefix packages\db run db:migrate
npm --prefix packages\contracts run build
npm --prefix packages\db run build
npm --prefix packages\db run db:seed
npm --prefix apps\api run seed:demo-data
```

The migration command is intended for development and may require permission to
create a shadow database. To inspect the resulting data with Prisma Studio:

```powershell
npm --prefix packages\db run db:studio
```

The three configured emails and passwords can be used to sign in as the admin,
employer, and job seeker. The seeder also creates a review-stage employer and a
second seeker using plus-address aliases and their corresponding configured
passwords. Application sign-in requires the additional authentication
configuration described in the [README](../README.md#demo-data).

The seeder refuses to modify existing accounts unless
`SEED_DEMO_ALLOW_EXISTING_USERS=true` is explicitly set. Before opting in, verify
that every configured and derived address is a dedicated demo account. Reruns
reset several fixtures but preserve existing applications and their histories;
use a fresh database for a clean application history. See the
[demo data section](../README.md#demo-data) for fixture details and limitations.
