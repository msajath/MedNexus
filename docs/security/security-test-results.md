# Fresh security and regression results — 2026-10-25

Candidate: local uncommitted `security-audit` changes over `5ec50cd2d1c401e2fa20971dde39e71efc42081c`. Results below are from this audit after code changes, not reused historical counts. Node24.11.1 / npm11.6.2 on Windows; synthetic disposable MongoDB7.0.14. Logs and machine results are ignored under `.security-audit.local/`; Playwright reports live under ignored frontend report/result directories. These may contain synthetic credentials and should not be published indiscriminately.

The 222 non-Markdown application/configuration/test/static files have candidate manifest SHA256 `c25fb41c3c62e5e93ee7af6f393dd9da361bb7fc75ad4c2abc05a8a8b03f70e9` (sorted path/content-hash entries; local `candidate-manifest.json`). This excludes reports, Git metadata and ignored operational files; it is a review fingerprint, not a signature or deployed-commit identity.

## Fresh local execution

| Command / check | Actual outcome | Scope and limits |
|---|---|---|
| backend `npm run test:coverage` | **247 passed**, 27 suites; exit0; **85 integration tests/8 suites skipped in this unit invocation** | Intentional no-MONGO_TEST_URI split; the same85integration tests ran separately below. Global coverage S67.24%, B58.93%, F55.39%, L69.42%; all existing global/file thresholds passed unchanged. Final run32.748s. |
| backend `npm run test:qa -- --testPathPatterns=tests/integration --coverage=false --json --outputFile=../.security-audit.local/backend-integration.json` | **85 passed**, 8 suites; **0 failed/0 pending**; exit0 | Actual isolated MongoDB, test-name guard, fixture writes only.116.909s. Includes3new privacy/fee regressions, booking/leave/refund/receipt races and auth/record/payout workflows. |
| frontend `npm run test:coverage` | **174 passed**, 19 files; **0 failed/0 skipped**; exit0 | Coverage S80.51%, B71.76%, F74.00%, L83.20%; thresholds unchanged.14.07s. Includes2LKR render regressions. |
| frontend `npm run test:e2e` | **48 passed**, **0 skipped/0 unexpected/0 flaky**; exit0 | Real API, desktopChromium/mobile emulation;8fresh spec/device environments with actual rate limits/inbox/DB. Merged machine stats expected48, duration289.068s. |
| frontend `npm run test:ui` | **14 passed**, **0 failed/0 skipped**; strict reporter exit0 | Desktop/mobile UI contract tests, approximately1.3minutes. Browser log has a non-security React controlled/uncontrolled input warning; no test assertion weakened. |
| frontend `npm run lint` | PASS, exit0 | Entire configured ESLint scope; no suppressions added. |
| frontend `npm run build` | PASS, exit0 | Production Vite build1.12s; no source-map option introduced. Does not prove cloud deployment. |
| both `npm ci --dry-run --ignore-scripts --no-audit --no-fund` | PASS, exit0 | Strict manifest/lock resolution validation; **not an actual clean install or lifecycle-script execution**. Manifests/locks unchanged and baseline hosted actual npmci passed. |
| backend/frontend `npm audit --audit-level=low --json` | Both **0 known advisories**, exit0 | Run initially and repeated after source remediation; registry reports include informational/low/moderate/high/critical0. |
| backend/frontend `npm audit --omit=dev --audit-level=low --json` | Both **0 known advisories**, exit0 | Fresh production-only audit repeated after fixes. No forced upgrades, override suppressions or dependency changes. |
| Gitleaks8.30.1 main history | PASS, **150 commits**, zero findings | Explicit main history, redacted report. Does not cover every local-only historical branch. |
| Gitleaks current candidate source | PASS, zero findings | Copy of tracked+nonignored new candidate files; excludes `.env`/ignored historical operational data. Final scan repeated after report consolidation. |
| actionlint1.7.12 | PASS, exit0 | Both workflow syntax/expressions; not a hosted execution. |
| `node scripts/checkComposeConfig.js` | PASS, developmentIsolation/productionSeparation true | Uses generated credentials/example env only, Compose config parser plus init-user contract; no database/container startup. |
| `git diff --check` | PASS | CRLF conversion notices are Git warnings, not failed whitespace checks. |

**568 distinct passing test executions**:247unit +85integration +174frontend +48real-APIbrowser +14UI. This total excludes focused/red-phase reruns and does not count the unit invocation's85skipped integrations twice. It is not a claim of exhaustive paths, all concurrency interleavings or production safety.

Focused evidence: bank disclosure and fee assignment reproduced on disposable Mongo before fixes;55focused backend tests and3new real-Mongo tests passed after corrections. LKR cash/auto-credit tests both failed before the format fix and then the full10case AdminAppointments suite passed. Production SMTP without STARTTLS rejected locally with no message delivered; test SMTP still delivered. Actual chunked baseline input reached a synthetic handler200, whereas candidate returned415; four raw-HTTP tests cover the correction and compatibility. Two oversized pathological email cases confirmed validators reject before the fallback regex/database (no timing assertion or DoS test).

## Failed/unavailable checks and limitations

- Local `docker version`: client installed, engine pipe absent. **Fresh image builds, container startup/smoke tests and OS image vulnerability scans were not run locally**. No attempt to alter WSL/Docker/Windows was made.
- Local CodeQL executable and OWASP ZAP unavailable. No fresh local CodeQL database or ZAP passive scan was run. Source review and authenticated read-only hosted-alert adjudication are distinct evidence.
- An initial repeat-audit wrapper guessed an unavailable npm CLI path and failed before npm ran; corrected invocation used npm alongside the installed Node executable. All four actual final audit commands returned0. Earlier output-path setup mistakes were corrected; missing output was never counted as a successful check.
- No new hosted workflow was triggered, branch pushed, PR merged, container image published or deployment made by this task. Current uncommitted fixes have **no hosted-run result**.
- No production DB tests, real credentials/accounts, active production scanning, malicious uploads or real bank transfers. Cloud access settings, backups, log controls and legal duties remain unverified as listed in residual risks.
- Browser mobile results are Chromium device emulation, not independent Safari/Firefox or physical-device testing.

## Existing hosted baseline — verified read-only

SHA `5ec50cd2d1c401e2fa20971dde39e71efc42081c`:

- [CI40134361292](https://github.com/msajath/MedNexus/actions/runs/40134361292): all10jobs successful—secrets, both checks, both dependency audits, backend integration, browserQA, containers, both image publishing jobs.
- [CodeQL40134361271](https://github.com/msajath/MedNexus/actions/runs/40134361271): successful analysis job, **23open alerts** still visible on the same SHA. Success does not mean no findings. Report triage:18false positives for reachable paths,2partial privacy concerns,3alerts map to one locally fixed seed-log issue.
- GitHub main protection/rules/rulesets: **failed configuration**, not enforced. Dependabot alert API403 and secret-scanning API404: **not verified**.

Old successful runs do not certify this patch or its deployed state. Existing hosted image success also does not substitute for a vulnerability scan or a new container build with the current patch.

## Anonymous health/header observations

No user login or clinical data request was made. Home/contact200with CSP/nosniff/frame denial and pre-existing edge HSTS. First frontend-proxied health exceeded20seconds; direct Render health200and subsequent warm proxy health/readiness200with no-store. Direct Render health lacked observed HSTS, so deployment environment/edge behavior needs review. These checks neither prove matching deployed SHAs nor eliminate Free-instance cold starts/historical502risk.

## Final verification decision

Code/input/output fixes and all selected local regression suites pass. No coverage gates, assertions, rate limits or audit levels were reduced. Second source review compared original findings with the final diff; dependency audits and candidate secret scan were repeated. Production approval remains blocked by open control gaps, missing external evidence and the absence of an approved staging/hosted validation of this patch.

**Release recommendation: NOT READY.**
