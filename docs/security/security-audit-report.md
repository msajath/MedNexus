# MedNexus security audit — 2026-10-25

## Executive assessment

**NOT READY for production approval.** Six confirmed defects are corrected in the local working tree, including a high-severity doctor bank-data disclosure to patients. Existing deployments have not received these changes. Eight confirmed weaknesses/control gaps remain, and production infrastructure, lawful processing arrangements and operational controls require owner verification. This is a source-backed assessment with isolated regression testing, not certification or a guarantee against compromise.

The user requested two agents. One reviewed the backend and reproduced privacy/fee defects with disposable MongoDB; the other reviewed frontend and DevSecOps behavior and reproduced incorrect LKR amounts. The coordinating agent verified standards, hosted metadata, scanner results, ingress behavior and full regression checks. Agents encountered a temporary usage limit and resumed; completed work is backed by the tests and paths below.

## Scope, stages and change control

Baseline: `main`, clean and synchronized at `5ec50cd2d1c401e2fa20971dde39e71efc42081c`. Inventory: **233 tracked files**: backend 89, frontend 116, existing docs 11, GitHub configuration 3, root/infra 14. Scope included all application routes, models, utilities, middleware, scripts, source/UI categories, configuration, dependency/lock metadata, tests, documentation and static asset references. Images/SVGs were reviewed as static asset inputs; no claim of forensic binary analysis is made. The endpoint matrix below covers 59 router handlers plus two operational endpoints.

Stage A was read-only for this team: code review, synthetic exploit evidence, dependency/secret checks and an initial finding inventory. Confirmed initial defects were bank-field exposure, self-assigned doctor fees, opportunistic SMTP, seed-password logging and LKR mislabeling. Only after both reviews completed was Stage B released for focused fixes and regressions. Later scanner triage and review of concurrent changes added the narrow chunked-body validation defect and explicit residual control gaps; these were not hidden to preserve an earlier inventory.

Another session switched the branch to `security-audit`, changed six middleware/header/test files and created seven draft reports during our review. Those changes were preserved and reviewed. The owner subsequently confirmed that session had finished and approved combining its work. These canonical reports replace its drafts with verified evidence; the original documents and code snapshot remain preserved in ignored `.security-audit.local/concurrent-draft/`. No reset, history rewrite, commit, push, merge, hosted workflow trigger, deployment, real financial transaction, credential rotation, cloud reconfiguration or production database operation was performed by this audit.

Tests used generated accounts and localhost databases guarded as `mednexus_qa` / `mednexus_browser_qa`. Production `medibook`, real patient records and ignored historical financial backups were not used for testing. Public checks were limited to anonymous static pages and health/readiness responses, with no active scanner or malicious uploads.

## Standards and legal source verification

Verified on the audit date: [ASVS 5.0.0](https://asvs.owasp.org/) as the stable application-verification baseline; [Web Top 10:2025](https://top10.owasp.org/2025/); [API Top 10:2023](https://api-security.owasp.org/); and the living [OWASP Cheat Sheets](https://cheatsheetseries.owasp.org/). The [ASVS matrix](asvs-requirements-matrix.md) uses versioned 5.0.0 identifiers and distinguishes tested controls from gaps and unverified requirements. No compliance percentage is claimed. Additional L3 considerations are evaluated separately.

Technical guidance checked: [Node.js security](https://nodejs.org/learn/getting-started/security-best-practices), [Express security](https://expressjs.com/en/advanced/best-practice-security/), [React raw HTML risks](https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html), [MongoDB Atlas shared responsibilities](https://www.mongodb.com/docs/atlas/setup-cluster-security/), and [Nodemailer SMTP TLS behavior](https://nodemailer.com/smtp). A clean package audit does not validate business authorization or cloud configuration.

Sri Lanka: the DPA lists [Act 9/2022](https://www.dpa.gov.lk/acts/Data%20Protection%20Act%20SL%20-%20English%20(2).pdf), [Amendment 22/2025](https://www.dpa.gov.lk/acts/22-2025_E_251104_201549.pdf), and [Gazette 2498/16](https://www.dpa.gov.lk/Gazet/2498-16_E.pdf). The latter appoints **1 January 2027** for sections 2/3 and Parts I/III. The old March 2025 commencement paragraph was repealed by [Gazette 2427/34](https://www.dpa.gov.lk/Gazet/G%2043988%20(E).pdf). Do not infer commencement of Parts II/VII from the newer order. The [DPA downloads page](https://www.dpa.gov.lk/guidelines.php) still labels several 2024 instruments as drafts and lists Public Sector Circular 01/2026; that circular's PDF was unavailable to this review.

Technical preparation should address lawful/special-category processing grounds, purpose, minimization, retention, integrity, transparency, accountability, impact assessment and cross-border processors. Counsel and the operator must establish actual applicability, current instruments, contacts, retention periods and response procedures. No automatic 72-hour rule, controller registration mandate, mandatory DPO appointment for this operator, or legal compliance conclusion is asserted. Rendering a privacy page cannot establish compliance.

## Architecture, assets and trust boundaries

```mermaid
flowchart LR
  B[Untrusted browser] -->|HTTPS and HttpOnly session cookie| V[Vercel React SPA]
  V -->|Same-origin /api rewrite over HTTPS| R[Render Express API]
  R --> I[4 MB JSON limit / unsafe-key rejection / origin and cookie-header checks / rate limits]
  I --> A[HS256 verification / active account / tokenVersion]
  A --> Z[Role and object/field authorization]
  Z --> L[Booking / records / leave / financial logic]
  L -->|Validated MongoDB TLS configuration| M[(MongoDB)]
  L -->|Production TLS required| S[SMTP reset delivery]
  Z --> P[Pending payout requests only]
  P -. no connected bank API .-> K[Bank of Ceylon onboarding]
```

The local container path is browser → Nginx → Express; its HTTP listener requires an external HTTPS terminator for real deployment. Actual provider TLS versions and proxy topology are not inferred from the diagram.

Assets are clinical records/attachments, patient identity and appointments, doctor bank details, credentials/reset codes, financial history and deployment write access. Attackers considered: unauthenticated users, malicious patients, unrelated/unapproved doctors, compromised administrators, dependency/CI contributors, transport adversaries and stolen database/read credentials. Authorized admin access is operational and financial; it is not automatic permission to view diagnoses or medical reports.

JWTs carry account ID/version, not a trusted client role; current roles/active state are fetched from MongoDB. Passwords use bcrypt cost **12**. Password policy is 10 Unicode code points minimum and 72 UTF-8 bytes maximum, with a small context/common-password denylist and no forced character classes. Cookie mutations require `X-MedNexus-Request: 1`; the origin allowlist restricts cross-origin browser use. Logout/password/email changes revoke earlier tokens globally using a per-user version. There is no per-device session registry, MFA or idle timeout.

Booking safety relies on unique indexes, conditional single-document updates, holds and idempotent completion credits. There are **no multi-document MongoDB transactions**. Doctor completion automatically credits the saved booked fee; receipts are distinct from charging a card or confirming a bank deposit. Payout routes save/cancel pending requests and report `transfersEnabled:false`; no real bank transfer is implemented. Existing schema acceptance of USD/LKR does not make aggregate/payout accounting safe for mixed currencies.

## Endpoint authorization matrix

All paths below include `/api`. Protected routes require a valid active account and matching tokenVersion. Router-level middleware applies to subrouters. IDs are validated in their actual body/query/path location; authorization does not depend on frontend hiding a page.

| Method and path | Access | Object/field boundary |
|---|---|---|
| GET `/health` | Public | Liveness metadata only; rate-limit exemption |
| GET `/ready` | Public | Bounded/coalesced DB ping; no record content |
| POST `/auth/register` | Public | Only patient/doctor; no admin role; server-controlled fee after fix |
| POST `/auth/login` | Public | IP and failed-account limits; generic invalid credentials |
| POST `/auth/forgot-password` | Public | Generic account response; 5/account/hour; hashed, five-minute code |
| POST `/auth/reset-password` | Public | Account + unexpired code; atomic consumption and revocation |
| POST `/auth/logout` | Any active role | Own account version increment; clear cookie |
| GET `/auth/me` | Any active role | Own profile; doctor may edit own bank details |
| PUT `/auth/profile` | Any active role | Own allowlisted fields; current password for email change |
| PUT `/auth/password` | Any active role | Current password; own password and session revocation |
| GET `/doctors` | Public | Approved/active public doctor fields; validated filters |
| GET `/doctors/specialties/list` | Public | Approved doctor specialties |
| GET `/doctors/platform-stats` | Public | Aggregate counts, no clinical content |
| GET `/doctors/:id` | Public | Approved/active public profile; ID validation |
| PUT `/doctors/profile` | Doctor | Doctor derived from own account; fee not editable |
| GET `/availability/:doctorId` | Public | Schedule only; no patients or leave reasons |
| GET `/availability/slots/:doctorId/:date` | Public | Validated approved/active/available doctor/date; no booking identity |
| PUT `/availability` | Doctor | Own seven-day schedule; weekends disabled |
| POST `/appointments` | Patient | Patient from session; validated doctor/future schedule/leave/unique slot; safe doctor fields |
| GET `/appointments/my` | Patient/doctor | Own patient or assigned doctor; safe population |
| GET `/appointments/all` | Admin | Operational projection, no clinical notes |
| PUT `/appointments/:id/reschedule` | Patient | Own active booking; fenced intent and unique slot |
| PUT `/appointments/:id/cancel` | Patient owner/admin | Pending/confirmed only |
| PUT `/appointments/:id/status` | Patient owner/assigned doctor/admin | Patient cancel-only; role-specific transitions; CAS and idempotent credit |
| GET `/records/my` | Patient | Own nondeleted records; minimal doctor fields |
| POST `/records` | Patient | Own upload; optional doctor ID cannot reveal financial profile |
| DELETE `/records/:id` | Patient | Own self-upload only; clinical appointment records immutable here |
| DELETE `/records/:id/attachments/:index` | Patient | Same ownership/clinical rule plus exact array index |
| GET `/records/patient/:patientId` | Verified doctor | Confirmed/completed treatment relationship; private records excluded; doctor/appointment scope |
| POST `/records/doctor-add` | Verified doctor | Matching own doctor + patient + confirmed/completed appointment |
| GET `/messages` | Any active role | Recipient equals authenticated account |
| PUT `/messages/:id/read` | Any active role | ID and recipient in update predicate |
| POST `/contact` | Public | Validated bounded message; 5/IP/hour |
| GET `/payments/my` | Doctor | Doctor derived from session, not caller ID; masked payout bank fields |
| GET `/leaves/my` | Verified doctor | Own doctor requests |
| POST `/leaves` | Verified doctor | Own dates/reason; overlap checks |
| PUT `/leaves/:id/cancel` | Verified doctor | Own pending request only |
| GET `/leaves` | Admin | Operational request review |
| GET `/leaves/:id/conflicts` | Admin | Limited scheduling conflicts, no diagnoses/hold secrets |
| PUT `/leaves/:id/review` | Admin | Review fence, doctor eligibility, overlap/bookings rechecked |
| GET `/admin/stats` | Admin | Operational totals |
| GET `/admin/earnings` | Admin | Financial totals; currency limitation remains |
| GET `/admin/users` | Admin | Account administration projection |
| PUT `/admin/verify-doctor/:userId` | Admin | Active doctor only; allowlisted response |
| POST `/admin/doctors` | Admin | Random initial credential; approved profile/default schedule |
| GET `/admin/doctors-detail` | Admin | Operational doctor/payroll setup; full bank access intentional here |
| GET `/admin/doctors/:userId` | Admin | Specific doctor account/profile |
| DELETE `/admin/users/:userId` | Admin | Soft deactivate; cannot deactivate other admins through this route |
| GET `/admin/recent-activity` | Admin | Operational activity; not a comprehensive security audit log |
| GET `/admin/contact-messages` | Admin | Contact handling |
| PUT `/admin/contact-messages/:id/status` | Admin | Validated ID/status allowlist |
| GET `/admin/appointments` | Admin | Validated status/date/doctor filters; no clinical fields |
| PUT `/admin/appointments/:id/status` | Admin | Conditional valid transition and idempotent credit |
| PUT `/admin/doctors/:id/fee` | Admin | Exact bounded numeric fee, at most two decimals |
| GET `/admin/records` | Admin | Always 403; all `/records` paths also exclude admin |
| POST `/admin/appointments/:id/payment` | Admin | Positive bounded USD cents; fingerprint/key replay and unique received index |
| POST `/admin/payments/:id/refund` | Admin | Atomic received→refunded; repeated/concurrent refund denied |
| GET `/admin/payments` | Admin | Validated doctor/appointment/status filters |
| POST `/admin/payouts` | Admin | Bounded unreserved balance; one active request/doctor; pending only |
| GET `/admin/payouts` | Admin | Masked account numbers; transfers disabled |
| POST `/admin/payouts/:id/cancel` | Admin | Pending-only conditional update |

Patient A/B records, unrelated doctors, admin clinical access and doctor-own earnings are exercised by the integration/security/workflow suites. This verifies those scenarios rather than claiming a proof over every possible interleaving. There is no route to revoke verification currently; if added, existing appointment/status permissions require a fresh eligibility review.

## Findings and scanner adjudication

See the complete [register](vulnerability-register.md). Counts describe local remediation, not deployed fixes, and include explicitly labeled control gaps:

| Severity | Confirmed | Fixed locally | Remaining |
|---|---:|---:|---:|
| Critical | 0 | 0 | 0 |
| High | 1 | 1 | 0 |
| Medium | 7 | 2 | 5 |
| Low | 6 | 3 | 3 |
| Informational vulnerabilities | 0 | 0 | 0 |
| **Total** | **14** | **6** | **8** |

Informational hardening observations are recorded separately, including the concurrent missing-user guard and explicit HSTS headers. They are not fabricated exploitable vulnerabilities. No risk has been marked accepted on the owner's behalf. CVSS numbers are omitted because deployment assumptions have not been established sufficiently for defensible vectors.

Fresh registry audits found zero known advisories in both projects (all dependencies and production-only). Main-history Gitleaks scanned 150 commits with zero findings. The working-tree source scan and final test evidence are listed in [test results](security-test-results.md). These checks do not establish that dependencies are vulnerability-free.

Read-only GitHub API verification found **23 open CodeQL alerts** on the exact baseline SHA despite a successful analysis job:

| Alert IDs | Classification and evidence |
|---|---|
| 32,31 | Injection false positives: strict ObjectId / anchored hex filter; admin-only payout routes; fixed query keys |
| 27,26,25 | Injection false positives: all bookingCoordination callers validate doctor/date or pass stored IDs/server timestamps; operators are constants |
| 24 | Injection false positive: admin leave status enum; server-built `$in` |
| 23,22 | Injection false positives: allowlisted admin appointment filters / role values; no caller-supplied operators |
| 21 | Injection false positive: typed status/doctor/appointment filters before payment query |
| 16 | Injection false positive: strict patient/appointment IDs plus verified assigned-doctor relationship |
| 14 | Injection false positive: strict contact ID and exact status enum |
| 10 | Injection false positive: bounded string doctor filters and literal string search; no dynamic regex |
| 9,8,7 | Injection false positives: strict booking doctor ID, validated dates/times and fixed status operators |
| 20,19 | Secret-in-GET false positives: validated appointment identifiers, not credentials; authorized admin filter |
| 17,2 | Partial privacy concern: patient resource IDs in paths; treatment authorization intact, production access-log handling not verified |
| 6,5,4 | Confirmed credential logs, grouped as SA-004; fixed locally; GitHub alerts remain open until reviewed/rerun |
| 1 | ReDoS false positive for the reachable path: `isEmail()` default max254 rejects pathological long input before fallback regex; two local HTTP regression cases confirm no database access |

Thus 18 alerts are source-reviewed false positives, two are partial privacy concerns and three map to one corrected finding. No alert was dismissed or rule suppressed. A fresh hosted CodeQL run of this unpushed patch was not triggered.

Other scanner-pattern checks found no application `dangerouslySetInnerHTML`, eval/dynamic-code execution, remote file-fetch endpoint or client-trusted role enforcement. Data-URL reports are restricted by type, name, signature and size and downloaded as authorized Blobs; PDF/image signatures are not malware detection or full content validation. No safe-scanner result substitutes for attachment malware controls or clinical data governance.

## Hosted and production evidence

Existing [CI run 40134361292](https://github.com/msajath/MedNexus/actions/runs/40134361292) has all ten jobs successful for baseline SHA `5ec50cd...`; [CodeQL run 40134361271](https://github.com/msajath/MedNexus/actions/runs/40134361271) succeeded for the same SHA. This is baseline evidence only. The new local audit patch has no hosted run because pushing or triggering workflows was prohibited.

GitHub API verified `main.protected:false`, no branch rules and no rulesets. Dependency alert API returned 403; secret-scanning API returned 404: their account-level state is **NOT VERIFIED**, not clean. Workflow publish jobs depend on all explicit security/test/container gates; CodeQL is a separate workflow, and no branch/ruleset currently forces a clean analysis or reviewed merge. External Vercel/Render auto-deploy controls are not verified.

Anonymous checks: homepage and `/contact` returned 200 with CSP/nosniff/frame denial and edge HSTS already present (two-year policy). The initial proxied `/api/health` exceeded 20 seconds, while direct Render health returned 200; later warm proxied health and readiness returned 200 in approximately 0.8/0.7 seconds with no-store. Direct Render health lacked HSTS in the observed response, differing from expected production Helmet configuration; environment/edge behavior requires operator verification. These observations do not establish deployed commit compatibility, prevent Free-instance cold starts, or resolve historical 502/no-deploy incidents permanently.

## Second review and release decision

The final diff was re-reviewed against original exploit evidence: positive doctor projections are present in all affected patient population paths; fees remain controlled by admin/server; SMTP fails closed without encryption in production; seeding hides success/error credentials; all three receipt/refund amount displays use the receipt currency; actual streamed non-JSON requests receive 415. Tests preserve legacy USD, legitimate booking, doctor/admin financial visibility, private-record rules and local QA mail behavior. No thresholds or rate limits were weakened.

Remaining issues, external settings and staged proposals are detailed in [residual risks](residual-risks.md). Complete [production checks](production-security-checklist.md), review the patch and approve an isolated staging release before considering production. The production bank-data issue remains exposed until a reviewed fix is deployed; this audit did not inspect real patient data to estimate prior exposure.

**Release recommendation: NOT READY.**
