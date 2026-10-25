# Local remediation summary

Scope: baseline `5ec50cd2d1c401e2fa20971dde39e71efc42081c` → current uncommitted `security-audit` tree. No push, deployment, database repair, money transfer or cloud configuration change. All existing concurrent changes were preserved. Full fresh results appear in [test results](security-test-results.md).

| Modified/new code or test | Original issue / correction | Security and compatibility effect | Verification |
|---|---|---|---|
| `backend/routes/appointmentRoutes.js` | Full doctor population → positive projections for booking and patient listing | Prevents private/future fields entering patient JSON; retains identities/specialties and booked fee where required | Unit routes; real-Mongo canaries; patient/doctor browser workflows |
| `backend/routes/medicalRecordRoutes.js` | Full doctor population → minimal fields on create/list | Patient-selected doctor ID cannot expose payroll data; original treatment/private-record rules retained | Real-Mongo record-create/list canaries; existing record/ownership suites |
| `backend/routes/authRoutes.js` | Applicant fee → server default100 | Prevents self-owned charge; admin fee workflow preserved; no existing fees migrated | Integration registers999, verifies100, admin sets75, booking snapshots75 |
| `backend/utils/mailer.js` | Opportunistic SMTP → production requireTLS | Plaintext-only/downgraded SMTP refuses delivery; secure465 and test loopback supported; production provider must supportTLS | Four transport/real local SMTP tests |
| `backend/seeder.js` | Password/raw-error logs → fixed safe instructions/errors; guarded importable entry | No credential echo; executable CLI still localhost-only; importing no longer seeds | Three success/failure/production-refusal tests |
| `frontend/src/components/AdminAppointmentPayment.jsx` | ImplicitUSD → receipt.currency in three render/confirmation calls | LKR shown correctly; undefined historical currency retainsUSD; no accounting migration or bank call | Two red-before/green-after LKR scenarios, full AdminAppointments suite |
| `frontend/src/tests/AdminAppointments.test.jsx` | Added LKR cash and auto-credit cases | Detects wrong currency before refund/reversal; asserts no financial mutation from rendering | Included in174 frontend tests |
| `backend/tests/integration/securityAuditRemediation.test.js` | New3 Mongo-backed cases | Actual schema/population and fee policy rather than mock-only assertions; isolated guarded database | Included in85 integration tests |
| `backend/tests/mailerSecurity.test.js` | New4 mail regressions | Confirms non-STARTTLS production refusal and test SMTP compatibility | Full backend coverage job |
| `backend/tests/seederSecurity.test.js` | New3 seed regressions | Confirms success/error confidentiality and no production connection/delete | Full backend coverage job |
| `backend/tests/securityAuditIngress.test.js` | New4 raw HTTP cases | Actual chunked requests without Content-Length, JSON/cookie protection, bodyless compatibility | Full backend coverage job |
| `backend/tests/routes/adminRoutes.test.js` | New2 bounded email rejection cases | Adjudicates CodeQL ReDoS against actual validator chain without timing-dependent assertions | Full backend coverage job |
| `backend/middleware/security.js` — concurrent | Includes Transfer-Encoding when deciding whether to requireJSON | Narrow ingress policy fix; no smuggling/authorization exploit claim | Actual baseline200→candidate415 and four new HTTP tests |
| `backend/middleware/auth.js` — concurrent | Missing req.user becomes403 | Defensive fail-closed improvement; no previously reachable role bypass claimed | Existing/new auth tests |
| `backend/tests/authMiddleware.test.js` — concurrent | Missing-user case | Verifies defensive403 | Full backend coverage job |
| `backend/tests/security.test.js` — concurrent | Front header config test and extra text media case | Config-presence proof only; raw streamed regression added separately | Full backend coverage job |
| `frontend/security-headers.conf` — concurrent | Explicit HSTS | Effective only over trusted HTTPS; outer terminator required, subdomain policy must be reviewed | Config assertion; anonymous Vercel header checks do not test Nginx runtime |
| `frontend/vercel.json` — concurrent | Explicit HSTS | Observed edge already hadHSTS; no proof of new deployed correction or preload registration | JSON/config assertion |

No package manifests/locks, CI gates, coverage thresholds, booking limits or production rate limits were changed. No financial amounts/history or active users were changed. All code corrections preserve existing role responsibilities; the only intended restrictions are private-field removal, ignored applicant fee, encrypted production mail and consistent media-type policy.

Authoritative documents are `docs/security/README.md` plus the seven canonical reports directly under `docs/security/`. After the owner approved combining the finished session's work, its drafts were replaced with verified evidence. Their original contents remain preserved in the ignored concurrent-draft backup. Raw local evidence is ignored and must not be published indiscriminately.

Exact report paths: `docs/security/security-audit-report.md`, `docs/security/vulnerability-register.md`, `docs/security/remediation-summary.md`, `docs/security/security-test-results.md`, `docs/security/asvs-requirements-matrix.md`, `docs/security/residual-risks.md`, `docs/security/production-security-checklist.md`, and `docs/security/README.md`. The table above lists every other changed/new file:18code/test/config files, including the six concurrent changes.

Suggested reviewed commits, if the owner authorizes later:

1. `fix: restrict patient doctor projections and protect admin fee ownership`
2. `fix: require production SMTP TLS and remove seed credential logging`
3. `fix: display receipt currency and verify streamed request protection`
4. `docs: record verified security audit and release blockers`

No commits were created by this audit. Review the complete current diff, including concurrent work, before committing.
