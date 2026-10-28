# MedNexus

MedNexus is a healthcare appointment platform with a React/Vite frontend and an
Express/MongoDB API. Patients discover doctors and manage appointments, doctors
manage their consulting schedules, and administrators oversee appointments,
doctor approvals, support enquiries and financial summaries.

Repository: [github.com/msajath/MedNexus](https://github.com/msajath/MedNexus).

## Objectives and implemented features

- Provide weekday doctor discovery and appointment booking, rescheduling and cancellation.
- Keep patient reports private and support patient/doctor access according to ownership and appointment relationships.
- Allow doctors to maintain profiles and weekly availability and request leave for administrator review.
- Give administrators operational appointment counts, doctor verification, consultation-charge management and support-enquiry triage.
- Credit completed consultations once and keep LKR and USD earnings, refunds, payout reservations and balances separate.
- Support account registration, sign-in, profile changes and five-minute password recovery with server-side validation.

| Role | Main interfaces and responsibilities |
| --- | --- |
| Public visitor | Home, doctor search/details, about, contact, registration and password recovery |
| Patient | Own appointments, profile, private uploaded reports and messages |
| Doctor | Own appointments, profile, weekly availability, leave applications, earnings and messages |
| Administrator | Operational dashboard, users and doctor approvals, doctor charges, appointment management, leave review, support enquiries and payout requests |

Administrators do not have access to clinical records. The payout portal records
requests and reservations; a bank transfer provider is not connected, so saving a
request does not send money to a doctor.

## Architecture and project structure

```mermaid
flowchart LR
    Browser[React browser application] --> Proxy[Same-origin /api proxy]
    Proxy --> API[Express API and authorization]
    API --> Models[Mongoose models]
    Models --> Mongo[(MongoDB)]
    API --> SMTP[SMTP password-recovery delivery]
```

Vite provides the development proxy. The frontend container uses Nginx, and the
hosted frontend uses Vercel rewrites to the Render API. Database credentials stay
on the backend; the browser never connects directly to MongoDB.

- `frontend/src/pages`, `components`, `hooks` and `utils`: React interfaces and shared client behaviour.
- `backend/routes`, `middleware`, `models` and `utils`: API handlers, validation, authorization and database operations.
- `backend/tests`, `frontend/src/tests`, `frontend/e2e` and `frontend/e2e-ui`: unit, integration and browser tests.
- `.github/workflows`: CI checks, security scans and gated container-image publication.
- `docs/evaluation`: the EC4307 rubric audit, CRUD evidence, database review and submission preparation.

## Requirements

Use Node.js 24 with npm. Native development also needs a separate local MongoDB
database; Docker Compose provides an alternative. Disposable QA can start its own
MongoDB process, but its first run needs network access to download the MongoDB
binary. Browser tests also require the Playwright Chromium browser.

## EC4307 evaluation materials

The evaluation follows the supplied 30-mark rubric. Complete CRUD on a suitable
main entity must be verified before the 16-mark cap can be removed. Appointment
cancellation and account deactivation are not represented as physical deletion.
See the dated evidence and verification status in these guides:

- [Rubric audit and feature inventory](docs/evaluation/ec4307-rubric-audit.md)
- [CRUD workflow and persistence verification](docs/evaluation/crud-verification.md)
- [Database design and actual-schema ERD](docs/evaluation/database-design-review.md)
- [Confirmed issues and local fixes](docs/evaluation/evaluation-bug-fixes.md)
- [Evidence-based mark estimate](docs/evaluation/final-mark-estimate.md)
- [Timed demonstration script and explanation questions](docs/evaluation/demo-script.md)
- [Report structure and submission checklist](docs/evaluation/submission-checklist.md)

These materials support preparation; they do not guarantee marks or establish
that the report, video or Google Sheet submission has been completed. Student
identity and index-number filenames must be verified before submission. Review
and understand AI-assisted changes and disclose assistance according to the
university's requirements.

## Local development with Docker

1. Copy root `.env.example` to `.env`.
2. Generate separate random values for `MONGO_PASSWORD`, `MONGO_APP_PASSWORD`, and `JWT_SECRET` using the
   command in `.env.example` and fill in the file.
3. Run `docker compose up --build --detach --wait`.
4. Open http://localhost:8080 and check http://localhost:8080/api/ready.

The browser calls `/api`; only the backend connects to MongoDB. Docker Compose
uses `NODE_ENV=development`, the separate `mednexus_development` database, and
the `mednexus-dev` project with its own `mongo_dev_data` volume. It creates a
restricted application user on that new volume. MongoDB is on an internal
network; neither MongoDB nor the backend publishes a host port. The frontend
is fixed to `127.0.0.1`, even if `HTTP_BIND` is set. Do not expose this HTTP
development stack or use it for real patient records.

Its explicit `DEV_COMPOSE_MONGO=1` opt-in permits plaintext only to authenticated
`mongodb:27017/mednexus_development` in development. Other remote connections
require TLS. Production cannot activate this exception, including for localhost;
certificate and hostname bypass options remain prohibited in every environment.
The old project's volumes are left intact; this change does not migrate data or
reset existing volumes. Do not delete a volume to repair a configuration error.

For production-like Atlas configuration, configure `.env.atlas` from
`.env.atlas.example`, then run `docker compose --env-file .env.atlas -f
docker-compose.atlas.yml up --build --detach --wait`.
That separate file retains `NODE_ENV=production` and requires remote TLS. Use a
separate database/user for staging. Render continues to use `backend/Dockerfile`
and its production environment, not the local-development Compose configuration.

Validate both files and the isolation rules without starting any containers or
reading real environment files:

```powershell
node scripts/checkComposeConfig.js
```

## Native development

Copy `backend/.env.example` to `backend/.env` and set the database URI and a
generated JWT secret. Use a separate development database, never production
patient data, for local development and evaluation.

In separate terminals:

```sh
cd backend
npm ci
npm run dev
```

```sh
cd frontend
npm ci
npm run dev
```

Vite proxies `/api` to port 5000. Open http://localhost:5173.
Native development supports plaintext loopback MongoDB; use TLS for remote
MongoDB/Atlas. Do not set `DEV_COMPOSE_MONGO` in native or hosted environments.

The example files list configuration names, not working production credentials:

| Purpose | Environment variable names |
| --- | --- |
| API/runtime | `PORT`, `NODE_ENV`, `CLINIC_TIME_ZONE`, `ALLOWED_ORIGINS`, `TRUST_PROXY` |
| Database | `MONGO_URI`, optional `MONGO_STANDARD_URI`; Compose additionally uses its example-file database-account variables |
| Sessions | `JWT_SECRET`, `JWT_EXPIRE` |
| Email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Administrator bootstrap | `ADMIN_EMAIL`, optional `ADMIN_NAME` |
| Local seeding | `SEED_PASSWORD` |
| Test isolation | `MONGO_TEST_URI`, `QA_MONGO_URI`, `QA_API_TARGET` |

Real administrator bootstrap uses `npm run bootstrap-admin` from `backend` and
then password recovery to set a private password. Configure email delivery first;
the randomly generated bootstrap password is not displayed. Do not run seed,
bootstrap or evaluation commands against the production database. Use the
disposable demonstration below when an evaluator needs synthetic role accounts.

## QA and security

From the repository root, run backend checks in one terminal:

```powershell
Set-Location backend
npm ci
npm run test:coverage
npm audit --audit-level=high
npm audit --omit=dev --audit-level=high
```

In another terminal, starting again at the repository root:

```powershell
Set-Location frontend
npm ci
npm run test:coverage
npm run lint
npm run build
npm audit --audit-level=high
npm audit --omit=dev --audit-level=high
```

For the optional database configuration audit, read
`backend/scripts/auditDatabaseSecurity.js` and point its configured connection at
an authorized nonproduction database before running `npm run audit:db` from
`backend`. That audit is separate from the disposable test commands.

Coverage gates are enforced by CI; the configured minimum global percentages
(statements / branches / functions / lines) are:

| Component | Minimum threshold |
| --- | --- |
| Backend | 58% / 48% / 45% / 62% |
| Frontend | 75% / 65% / 70% / 77% |

The authentication middleware, MongoDB security utility and payment model also
have stricter module-specific gates in `backend/jest.config.js`. The
[dated evaluation audit](docs/evaluation/ec4307-rubric-audit.md) records the actual
executed tests, counts, coverage and limitations. Test presence is not a passed
result. Backend unit runs intentionally skip MongoDB integration tests when
`MONGO_TEST_URI` is absent; run those tests separately and do not count the skips
as successful integration coverage.

The required GitHub Actions `dependency-audit` job runs full and
production-only audits for both components. High and critical findings fail
the job; moderate and low findings remain visible in the audit output and
uploaded JSON artifacts. Audit failures caused by registry or network errors
also fail the job. Dependency updates are not applied automatically.

Backend integration tests run in GitHub Actions against an ephemeral MongoDB
service at `127.0.0.1`, never against Atlas. Locally, set `MONGO_TEST_URI`
only to a localhost database whose name ends in `_test`, `_ci`, or `_qa`, then
run:

```powershell
Set-Location backend
$env:NODE_ENV = "test"
$env:MONGO_TEST_URI = "mongodb://127.0.0.1:27017/mednexus_ci"
npm test -- --testPathPatterns=tests/integration
Remove-Item Env:MONGO_TEST_URI
Remove-Item Env:NODE_ENV
```

When Docker is unavailable, the backend also provides a disposable
`mongodb-memory-server` runner that requires no database setup:

```powershell
Set-Location backend
npm run test:qa -- --testPathPatterns=tests/integration --coverage=false
```

This runner creates synthetic data, uses a temporary database, and stops the
MongoDB process after Jest exits. It must not be configured with an Atlas URI.
Browser QA uses the same isolated strategy through `backend/scripts/qaServer.js`.
From `frontend`, install the browser once and run both browser suites:

```powershell
npx playwright install chromium
npm run test:ui
npm run test:e2e
```

The real-API runner starts fresh disposable environments for each workflow and
device. It rejects skipped, failed or flaky tests and shuts its servers down
afterward. UI-contract tests use mocked responses, so they complement rather
than replace the real-API/database evidence. GitHub Actions additionally checks
Compose isolation and container readiness before publishing release images.

To inspect CI results, open the repository's **Actions** tab, select the
workflow run, and open `dependency-audit`, `backend-integration`, or `checks`.
Failed tests appear in the job log. Skipped tests appear in Jest's summary and
are not treated as successful integration coverage; the CI integration job
fails if any integration suite or test is skipped. Audit JSON reports are
available under the workflow run's **Artifacts** section.

To rerun a failed workflow, open the failed run, choose **Re-run failed jobs**,
and inspect the new run rather than assuming the previous result changed.
Never use `npm audit fix --force` without reviewing compatibility and a
separate dependency change.

CodeQL is a separate conditional workflow. When it is skipped under the
repository's existing configuration, report it as skipped, not as a successful
security scan.

New passwords require at least 10 characters and no more than 72 UTF-8 bytes.
Common passwords and passwords matching the account name or email are rejected.
Password reset codes expire after five minutes.
Production sessions use Secure, HttpOnly cookies; serve the site and API through
the same HTTPS origin. Configure SMTP for production password recovery.

## Manual demonstration with disposable data

This local-only environment provides synthetic accounts and a temporary MongoDB
database. It does not use the live application's database URI. Keep it bound to
loopback, do not expose its QA mailbox endpoint, and do not use these accounts or
their shared password on any hosted system.

Install both packages with `npm ci` in their respective directories first. In a
PowerShell terminal at the repository root, start the QA API:

```powershell
Remove-Item Env:QA_MONGO_URI -ErrorAction SilentlyContinue
node backend/scripts/qaServer.js
```

In a second terminal, starting at the repository root:

```powershell
Set-Location frontend
$env:QA_API_TARGET = "http://127.0.0.1:5001"
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Open **http://127.0.0.1:5174**. Use this exact host and port because the QA API's
allowed origin is configured for it; substituting `localhost` changes the origin.

| Synthetic QA role | Email | Password |
| --- | --- | --- |
| Patient | `patient@qa.example` | `QA-password-123456` |
| Doctor | `doctor@qa.example` | `QA-password-123456` |
| Administrator | `admin@qa.example` | `QA-password-123456` |

These fixed credentials belong only to disposable fixtures in
`backend/scripts/qaServer.js`. Restarting that entry point resets the QA data;
page reloads during the running demonstration retain database changes. Stop
both terminals with Ctrl+C when finished. Do not run browser tests concurrently
with this manual environment because the automated runner owns the same ports.

The local evaluation selects hospital support enquiries (`ContactMessage`) to
avoid deleting clinical or financial history. Follow the implementation and
actual pass/fail evidence in the [CRUD verification guide](docs/evaluation/crud-verification.md),
then use the [demonstration script](docs/evaluation/demo-script.md) to rehearse a
maximum-five-minute recording with the student's camera enabled. Capture only
synthetic data and keep credentials, tokens and environment files off screen.
