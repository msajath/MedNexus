# ASVS 5.0.0 requirement assessment

Target: applicable **Level2**, including underlying Level1 controls. Current stable version checked2026-10-25 through [OWASP](https://asvs.owasp.org/) and the [tagged official requirement JSON](https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/docs_en/OWASP_Application_Security_Verification_Standard_5.0.0_en.json). Identifiers below are validated against that release; descriptions are intentionally not copied. Read each requirement in the source before treating a scoped evidence statement as full assurance.

This inventory lists every release requirement labeledL1/L2 (253 rows), preventing silently omitted/unassessed requirements. VERIFIED means the explicitly stated repository/test scope only; PARTIAL/FAILED/NOT VERIFIED controls block a fullL2 claim. N/A is tied to absent features, not an exemption for sensitive healthcare data. No score, percentage or certification is claimed. See the main report and test evidence for actual routes, fixtures and deployment limitations.

| ASVS identifier | Standard level | Assessment | Evidence / limit |
|---|---|---|---|
| v5.0.0-1.1.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.1.2 | L2 | VERIFIED (reviewed paths) | React escapes text; JSON responses, no raw HTML sink; frontend source review and browser input scenarios. |
| v5.0.0-1.2.1 | L1 | VERIFIED (reviewed paths) | React escapes text; JSON responses, no raw HTML sink; frontend source review and browser input scenarios. |
| v5.0.0-1.2.2 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.2.3 | L1 | VERIFIED (reviewed paths) | React escapes text; JSON responses, no raw HTML sink; frontend source review and browser input scenarios. |
| v5.0.0-1.2.4 | L1 | VERIFIED (reviewed paths) | Fixed Mongoose query shapes, strict IDs/types and unsafe-key rejection; 15 CodeQL paths adjudicated; injection integration tests. |
| v5.0.0-1.2.5 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.2.6 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-1.2.7 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-1.2.8 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-1.2.9 | L2 | VERIFIED (reviewed paths) | Public doctor search is literal includes; no caller-built regex; admin email validator bounds fallback regex, two regression cases. |
| v5.0.0-1.3.1 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.3.2 | L1 | VERIFIED (reviewed paths) | No application eval or dynamic-code sink found in exhaustive source review. Tool-only VM fixtures are not user input execution. |
| v5.0.0-1.3.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.3.4 | L2 | VERIFIED (rejection) | User SVG uploads rejected; static repository SVG assets only. reportAttachments/profile validation and tests. |
| v5.0.0-1.3.5 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.3.6 | L2 | VERIFIED (no feature) | No API accepting arbitrary remote-fetch URL; SMTP and Mongo hosts are operator configuration, not request inputs. |
| v5.0.0-1.3.7 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.3.8 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-1.3.9 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-1.3.10 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.3.11 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.4.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.4.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.4.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-1.5.1 | L1 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-1.5.2 | L2 | VERIFIED (reviewed paths) | JSON object policy; unsafe Mongo/prototype/dotted keys rejected recursively with depth limit; security.test.js. |
| v5.0.0-2.1.1 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-2.1.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-2.1.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-2.2.1 | L1 | PARTIAL | Server validators plus schedule/leave/payment relationship tests; broad conformance not established for every business-limit combination. |
| v5.0.0-2.2.2 | L1 | PARTIAL | Server validators plus schedule/leave/payment relationship tests; broad conformance not established for every business-limit combination. |
| v5.0.0-2.2.3 | L2 | PARTIAL | Server validators plus schedule/leave/payment relationship tests; broad conformance not established for every business-limit combination. |
| v5.0.0-2.3.1 | L1 | VERIFIED (tested flows) | Role-specific status state machine, fenced booking/reschedule/leave, unique slot and idempotent completion; real Mongo integration. |
| v5.0.0-2.3.2 | L2 | PARTIAL | Single-document CAS/unique indexes and recoverable credit retry; no all-or-nothing multi-document transaction/provisioning guarantee. |
| v5.0.0-2.3.3 | L2 | PARTIAL | Single-document CAS/unique indexes and recoverable credit retry; no all-or-nothing multi-document transaction/provisioning guarantee. |
| v5.0.0-2.3.4 | L2 | VERIFIED (tested flows) | Role-specific status state machine, fenced booking/reschedule/leave, unique slot and idempotent completion; real Mongo integration. |
| v5.0.0-2.4.1 | L2 | PARTIAL | Global/auth limits and request/file bounds tested; unbounded response histories and per-process quota SA-010/OBS-03 remain. |
| v5.0.0-3.2.1 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-3.2.2 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-3.3.1 | L1 | FAILED baseline control | Production Secure flag exists but session cookie has no __Host-/__Secure- prefix; threat/compatibility review remains. No subdomain takeover proven. |
| v5.0.0-3.3.2 | L2 | VERIFIED (repository) | SameSite=Lax and HttpOnly session via Set-Cookie; no JWT in JSON/localStorage; cookie request header and origin checks. Production flags not observed via real login. |
| v5.0.0-3.3.3 | L2 | FAILED baseline control | Production Secure flag exists but session cookie has no __Host-/__Secure- prefix; threat/compatibility review remains. No subdomain takeover proven. |
| v5.0.0-3.3.4 | L2 | VERIFIED (repository) | SameSite=Lax and HttpOnly session via Set-Cookie; no JWT in JSON/localStorage; cookie request header and origin checks. Production flags not observed via real login. |
| v5.0.0-3.4.1 | L1 | PARTIAL | Concurrent explicit HSTS and existing observed Vercel edge HSTS; direct Render header absent and custom-domain subdomains not verified. |
| v5.0.0-3.4.2 | L1 | VERIFIED (repository) | Exact CORS allowlist, credentials true, no sensitive wildcard; origin/preflight tests. Actual provider env remains unverified. |
| v5.0.0-3.4.3 | L2 | PARTIAL | Frontend CSP self scripts/object-none/frame denial; base-uri self rather than stricter none; actual full ASVS policy requirement not claimed. |
| v5.0.0-3.4.4 | L2 | VERIFIED (sampled edges) | Config plus anonymous home/contact: nosniff, strict-origin-when-cross-origin and frame-ancestors none. Full private/cloud path coverage not established. |
| v5.0.0-3.4.5 | L2 | VERIFIED (sampled edges) | Config plus anonymous home/contact: nosniff, strict-origin-when-cross-origin and frame-ancestors none. Full private/cloud path coverage not established. |
| v5.0.0-3.4.6 | L2 | VERIFIED (sampled edges) | Config plus anonymous home/contact: nosniff, strict-origin-when-cross-origin and frame-ancestors none. Full private/cloud path coverage not established. |
| v5.0.0-3.5.1 | L1 | PARTIAL | Cookie mutation protection and exact origins reviewed; entire section depends on browser/ingress configuration. |
| v5.0.0-3.5.2 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-3.5.3 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-3.5.4 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-3.5.5 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-3.7.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-3.7.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-4.1.1 | L1 | VERIFIED (tested responses) | Express JSON/static content types; security tests and safe report download types. |
| v5.0.0-4.1.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-4.1.3 | L2 | PARTIAL | getTrustProxySetting and forwarded-header tests; actual Render proxy chain/allowed origins not verified. |
| v5.0.0-4.2.1 | L2 | PARTIAL | Raw chunked non-JSON rejection tested; Node/edge request-boundary consistency not exhaustively tested; no smuggling claim. |
| v5.0.0-4.3.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-4.3.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-4.4.1 | L1 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-4.4.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-4.4.3 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-4.4.4 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-5.1.1 | L2 | VERIFIED (reports) | reportAttachments.js documents 3 PDF/PNG/JPEG/WebP files, 700KB each; validation text and tests. Avatar policy differs. |
| v5.0.0-5.2.1 | L1 | PARTIAL | Report name/type/base64/signature/size tested; avatar only format/length checks and no decode complexity/malware pipeline. |
| v5.0.0-5.2.2 | L1 | PARTIAL | Report name/type/base64/signature/size tested; avatar only format/length checks and no decode complexity/malware pipeline. |
| v5.0.0-5.2.3 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-5.3.1 | L1 | VERIFIED (storage design) | Private data URLs in Mongo records, no user-chosen filesystem path/static report directory; ownership checks. |
| v5.0.0-5.3.2 | L1 | VERIFIED (storage design) | Private data URLs in Mongo records, no user-chosen filesystem path/static report directory; ownership checks. |
| v5.0.0-5.4.1 | L2 | PARTIAL | Report filenames reject separators/control chars; authorized Blob downloads. No complete browser/metadata/CDR assurance. |
| v5.0.0-5.4.2 | L2 | PARTIAL | Report filenames reject separators/control chars; authorized Blob downloads. No complete browser/metadata/CDR assurance. |
| v5.0.0-5.4.3 | L2 | FAILED baseline control | No antivirus scanner for valid-format reports; signature checking is not malware scanning. Provider/pipeline approval required. |
| v5.0.0-6.1.1 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-6.1.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-6.1.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-6.2.1 | L1 | VERIFIED (repository/tested flows) | 10codepoint minimum, password change/current password, passphrases and paste allowed, masked inputs; no periodic rotation. Auth/frontend lifecycle tests. |
| v5.0.0-6.2.2 | L1 | VERIFIED (repository/tested flows) | 10codepoint minimum, password change/current password, passphrases and paste allowed, masked inputs; no periodic rotation. Auth/frontend lifecycle tests. |
| v5.0.0-6.2.3 | L1 | VERIFIED (repository/tested flows) | 10codepoint minimum, password change/current password, passphrases and paste allowed, masked inputs; no periodic rotation. Auth/frontend lifecycle tests. |
| v5.0.0-6.2.4 | L1 | FAILED baseline control | 24-entry common/context list, no vetted breached corpus; SA-012. |
| v5.0.0-6.2.5 | L1 | VERIFIED (repository/tested flows) | 10codepoint minimum, password change/current password, passphrases and paste allowed, masked inputs; no periodic rotation. Auth/frontend lifecycle tests. |
| v5.0.0-6.2.6 | L1 | VERIFIED (repository/tested flows) | 10codepoint minimum, password change/current password, passphrases and paste allowed, masked inputs; no periodic rotation. Auth/frontend lifecycle tests. |
| v5.0.0-6.2.7 | L1 | VERIFIED (repository/tested flows) | 10codepoint minimum, password change/current password, passphrases and paste allowed, masked inputs; no periodic rotation. Auth/frontend lifecycle tests. |
| v5.0.0-6.2.8 | L1 | PARTIAL | New credentials bounded by72UTF8bytes and not trimmed; 64ASCII permitted. Bcrypt limits multibyte length; exact all-path input equivalence requires further review. |
| v5.0.0-6.2.9 | L2 | PARTIAL | New credentials bounded by72UTF8bytes and not trimmed; 64ASCII permitted. Bcrypt limits multibyte length; exact all-path input equivalence requires further review. |
| v5.0.0-6.2.10 | L2 | VERIFIED (repository/tested flows) | 10codepoint minimum, password change/current password, passphrases and paste allowed, masked inputs; no periodic rotation. Auth/frontend lifecycle tests. |
| v5.0.0-6.2.11 | L2 | PARTIAL | Name/email/repeat deny rules implemented; complete documented context inventory not established. |
| v5.0.0-6.2.12 | L2 | FAILED baseline control | 24-entry common/context list, no vetted breached corpus; SA-012. |
| v5.0.0-6.3.1 | L1 | PARTIAL | Login10failed/account/hour plusIP; forgot/reset5/account/hour; single-process store and full credential-stuffing strategy remain. |
| v5.0.0-6.3.2 | L1 | PARTIAL | No public admin registration/default production credentials in app startup; localhost seeder isolated. Actual deployed account inventory not inspected. |
| v5.0.0-6.3.3 | L2 | FAILED baseline control | Password-only privileged access; no second factor. SA-009. |
| v5.0.0-6.3.4 | L2 | PARTIAL | Cookie/Bearer use shared protect; production recovery transport corrected; bootstrap/dev tools inspected. Complete operational pathway documentation outstanding. |
| v5.0.0-6.4.1 | L1 | PARTIAL | Bootstrap/admin-doctor initial password cryptorandom and not returned; user sets via reset. Generated initial secret itself not separately expiry-bound. |
| v5.0.0-6.4.2 | L1 | VERIFIED (absence) | No password hints or knowledge-based recovery found. |
| v5.0.0-6.4.3 | L2 | PARTIAL | 5minute single-use throttled reset and revocation tested; low-entropy hash storage/email ownership and MFA lifecycle gaps remain. |
| v5.0.0-6.4.4 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-6.5.1 | L2 | VERIFIED (recovery codes) | CSPRNG, 5minute expiry and conditional single-use reset; replay/race lifecycle tests. Not a claim of MFA support. |
| v5.0.0-6.5.2 | L2 | FAILED baseline control | Six-digit code uses fast unsalted SHA256; SA-013 offline verifier design proposal. |
| v5.0.0-6.5.3 | L2 | VERIFIED (recovery codes) | CSPRNG, 5minute expiry and conditional single-use reset; replay/race lifecycle tests. Not a claim of MFA support. |
| v5.0.0-6.5.4 | L2 | PARTIAL | Six decimal digits in range100000..999999; bounded/throttled use. No stronger recovery factor or strict entropy assurance claimed. |
| v5.0.0-6.5.5 | L2 | VERIFIED (recovery codes) | CSPRNG, 5minute expiry and conditional single-use reset; replay/race lifecycle tests. Not a claim of MFA support. |
| v5.0.0-6.6.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-6.6.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-6.6.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-6.8.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-6.8.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-6.8.3 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-6.8.4 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-7.1.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-7.1.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-7.1.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-7.2.1 | L1 | VERIFIED (tested flows) | Server jwt.verify plus current active/version DB checks; dynamically signed JWT; middleware/lifecycle tests. |
| v5.0.0-7.2.2 | L1 | VERIFIED (tested flows) | Server jwt.verify plus current active/version DB checks; dynamically signed JWT; middleware/lifecycle tests. |
| v5.0.0-7.2.3 | L1 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-7.2.4 | L1 | PARTIAL | Login issues token; prior sessions remain valid until version revocation/expiry. No per-session registry or mandatory prior-token termination on each login. |
| v5.0.0-7.3.1 | L2 | FAILED baseline control | No server-enforced inactivity timeout; SA-014. |
| v5.0.0-7.3.2 | L2 | PARTIAL | Default7day absolute expiry; clinical risk policy and actual production JWT_EXPIRE not verified. |
| v5.0.0-7.4.1 | L1 | VERIFIED (tested flows) | Logout/password/reset revocation; inactive-user rejection; visible logout; global tokenVersion lifecycle tests. |
| v5.0.0-7.4.2 | L1 | VERIFIED (tested flows) | Logout/password/reset revocation; inactive-user rejection; visible logout; global tokenVersion lifecycle tests. |
| v5.0.0-7.4.3 | L2 | VERIFIED (tested flows) | Logout/password/reset revocation; inactive-user rejection; visible logout; global tokenVersion lifecycle tests. |
| v5.0.0-7.4.4 | L2 | VERIFIED (tested flows) | Logout/password/reset revocation; inactive-user rejection; visible logout; global tokenVersion lifecycle tests. |
| v5.0.0-7.4.5 | L2 | PARTIAL | Admin deactivation invalidates target access, but no explicit separate all-users/session-management facility. |
| v5.0.0-7.5.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-7.5.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-7.6.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-7.6.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-8.1.1 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-8.1.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-8.2.1 | L1 | VERIFIED (reviewed/tested paths) | Complete61endpoint matrix; server role/ownership and treating-doctor/private-record integration scenarios; admin clinical denial. |
| v5.0.0-8.2.2 | L1 | VERIFIED (reviewed/tested paths) | Complete61endpoint matrix; server role/ownership and treating-doctor/private-record integration scenarios; admin clinical denial. |
| v5.0.0-8.2.3 | L2 | VERIFIED (reviewed/tested paths after fix) | Positive doctor projections, admin appointment/account minimization; synthetic current/future private-field canaries absent. SA-001 fixed locally. |
| v5.0.0-8.3.1 | L1 | VERIFIED (reviewed/tested paths) | Complete61endpoint matrix; server role/ownership and treating-doctor/private-record integration scenarios; admin clinical denial. |
| v5.0.0-8.4.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-9.1.1 | L1 | VERIFIED (repository/tests) | HS256 allowlist and configured key, signature/expiry/current-user checks; no request-supplied key URL. Production key stewardship unverified. |
| v5.0.0-9.1.2 | L1 | VERIFIED (repository/tests) | HS256 allowlist and configured key, signature/expiry/current-user checks; no request-supplied key URL. Production key stewardship unverified. |
| v5.0.0-9.1.3 | L1 | VERIFIED (repository/tests) | HS256 allowlist and configured key, signature/expiry/current-user checks; no request-supplied key URL. Production key stewardship unverified. |
| v5.0.0-9.2.1 | L1 | VERIFIED (repository/tests) | HS256 allowlist and configured key, signature/expiry/current-user checks; no request-supplied key URL. Production key stewardship unverified. |
| v5.0.0-9.2.2 | L2 | PARTIAL | One app token purpose but no explicit audience/issuer/type separation; cross-service key reuse not verified. |
| v5.0.0-9.2.3 | L2 | PARTIAL | One app token purpose but no explicit audience/issuer/type separation; cross-service key reuse not verified. |
| v5.0.0-9.2.4 | L2 | PARTIAL | One app token purpose but no explicit audience/issuer/type separation; cross-service key reuse not verified. |
| v5.0.0-10.1.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.1.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.2.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.2.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.3.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.3.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.3.3 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.3.4 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.1 | L1 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.2 | L1 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.3 | L1 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.4 | L1 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.5 | L1 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.6 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.7 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.8 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.9 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.10 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.4.11 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.5.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.5.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.5.3 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.5.4 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.5.5 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.6.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.6.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.7.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.7.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-10.7.3 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-11.1.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.1.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.2.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.2.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.2.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.3.1 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.3.2 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.3.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.4.1 | L1 | VERIFIED (reviewed use) | bcrypt12 password hooks; Node crypto CSPRNG and SHA256 for hashes/fingerprints. Recovery-code exception is separately failed6.5.2; no claim about live stored hash inventory. |
| v5.0.0-11.4.2 | L2 | VERIFIED (reviewed use) | bcrypt12 password hooks; Node crypto CSPRNG and SHA256 for hashes/fingerprints. Recovery-code exception is separately failed6.5.2; no claim about live stored hash inventory. |
| v5.0.0-11.4.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.4.4 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-11.5.1 | L2 | VERIFIED (reviewed use) | bcrypt12 password hooks; Node crypto CSPRNG and SHA256 for hashes/fingerprints. Recovery-code exception is separately failed6.5.2; no claim about live stored hash inventory. |
| v5.0.0-11.6.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-12.1.1 | L1 | NOT VERIFIED | Actual deployed protocol/cipher/certificate settings not exhaustively inspected. |
| v5.0.0-12.1.2 | L2 | NOT VERIFIED | Actual deployed protocol/cipher/certificate settings not exhaustively inspected. |
| v5.0.0-12.1.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-12.2.1 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-12.2.2 | L1 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-12.3.1 | L2 | PARTIAL | Production Mongo URI validation/certificate-bypass refusal and SMTP requireTLS tests; provider runtime/proxy/SMTP settings not verified. |
| v5.0.0-12.3.2 | L2 | PARTIAL | Production Mongo URI validation/certificate-bypass refusal and SMTP requireTLS tests; provider runtime/proxy/SMTP settings not verified. |
| v5.0.0-12.3.3 | L2 | PARTIAL | Atlas deployment remoteTLS guarded; local Compose plaintext is isolated development. Actual internal production network not verified. |
| v5.0.0-12.3.4 | L2 | PARTIAL | Atlas deployment remoteTLS guarded; local Compose plaintext is isolated development. Actual internal production network not verified. |
| v5.0.0-13.1.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-13.2.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-13.2.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-13.2.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-13.2.4 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-13.2.5 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-13.3.1 | L2 | NOT VERIFIED | Env-based secrets only; provider vault/access/rotation and operator roles require external evidence. |
| v5.0.0-13.3.2 | L2 | NOT VERIFIED | Env-based secrets only; provider vault/access/rotation and operator roles require external evidence. |
| v5.0.0-13.4.1 | L1 | VERIFIED (repository build design) | Docker contexts ignore source-control/env files; Nginx serves dist and does not enable autoindex. Current container runtime not executed locally. |
| v5.0.0-13.4.2 | L2 | PARTIAL | No application debug route or TRACE handler; intended limited health/ready. Live component debug/method policies not exhaustively tested. |
| v5.0.0-13.4.3 | L2 | VERIFIED (repository build design) | Docker contexts ignore source-control/env files; Nginx serves dist and does not enable autoindex. Current container runtime not executed locally. |
| v5.0.0-13.4.4 | L2 | PARTIAL | No application debug route or TRACE handler; intended limited health/ready. Live component debug/method policies not exhaustively tested. |
| v5.0.0-13.4.5 | L2 | PARTIAL | No application debug route or TRACE handler; intended limited health/ready. Live component debug/method policies not exhaustively tested. |
| v5.0.0-14.1.1 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-14.1.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-14.2.1 | L1 | PARTIAL | No password/JWT/bank value in application request URLs; opaque patient/appointment path IDs still need access-log privacy review (CodeQL2/17). |
| v5.0.0-14.2.2 | L2 | PARTIAL | API no-store middleware and sampled live health headers; authenticated provider cache behavior not tested. |
| v5.0.0-14.2.3 | L2 | PARTIAL | No clinical analytics tracker found; Google font metadata/actual processor contracts and deployments need operator review. |
| v5.0.0-14.2.4 | L2 | PARTIAL | Role restrictions and TLS config exist; retention, log governance, malware, provider keys and privacy policies unverified. |
| v5.0.0-14.3.1 | L1 | PARTIAL | No frontend auth token persistence; complete browser cache/back-forward session behavior not exhaustively verified. |
| v5.0.0-14.3.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-14.3.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-15.1.1 | L1 | PARTIAL | Lockfiles/audits/Dependabot config; publish SBOM/provenance enabled. Remediation SLA, deployed inventory and OS scan absent/unverified. |
| v5.0.0-15.1.2 | L2 | PARTIAL | Lockfiles/audits/Dependabot config; publish SBOM/provenance enabled. Remediation SLA, deployed inventory and OS scan absent/unverified. |
| v5.0.0-15.1.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-15.2.1 | L1 | PARTIAL | Four npm audits0knownadvisories now; not assurance of all components/OS or deployed update timelines. |
| v5.0.0-15.2.2 | L2 | PARTIAL | Global/auth limits and request/file bounds tested; unbounded response histories and per-process quota SA-010/OBS-03 remain. |
| v5.0.0-15.2.3 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-15.3.1 | L1 | VERIFIED (reviewed/tested paths after fix) | Positive doctor projections, admin appointment/account minimization; synthetic current/future private-field canaries absent. SA-001 fixed locally. |
| v5.0.0-15.3.2 | L2 | NOT VERIFIED | No complete requirement-specific assurance established. Source review alone does not satisfy the full standard; see residual risks and production checklist. |
| v5.0.0-15.3.3 | L2 | VERIFIED (reviewed/tested paths after fix) | Explicit write allowlists; applicant fee excluded, admin-only role/fee, no caller owner/status override; integration regressions. |
| v5.0.0-15.3.4 | L2 | PARTIAL | getTrustProxySetting and forwarded-header tests; actual Render proxy chain/allowed origins not verified. |
| v5.0.0-15.3.5 | L2 | PARTIAL | Most critical values use strict validators; some admin repeated-query scalar coercion remains bounded and non-escalating, not universal strict-type assurance. |
| v5.0.0-15.3.6 | L2 | VERIFIED (reviewed paths) | JSON object policy; unsafe Mongo/prototype/dotted keys rejected recursively with depth limit; security.test.js. |
| v5.0.0-15.3.7 | L2 | PARTIAL | Most critical values use strict validators; some admin repeated-query scalar coercion remains bounded and non-escalating, not universal strict-type assurance. |
| v5.0.0-16.1.1 | L2 | NOT VERIFIED | Complete operational logging inventory/correlation/time/access/sink policy not supplied. SA-008. |
| v5.0.0-16.2.1 | L2 | NOT VERIFIED | Complete operational logging inventory/correlation/time/access/sink policy not supplied. SA-008. |
| v5.0.0-16.2.2 | L2 | NOT VERIFIED | Complete operational logging inventory/correlation/time/access/sink policy not supplied. SA-008. |
| v5.0.0-16.2.3 | L2 | NOT VERIFIED | Complete operational logging inventory/correlation/time/access/sink policy not supplied. SA-008. |
| v5.0.0-16.2.4 | L2 | NOT VERIFIED | Complete operational logging inventory/correlation/time/access/sink policy not supplied. SA-008. |
| v5.0.0-16.2.5 | L2 | PARTIAL | Safe API errors and seed logs corrected; full infrastructure/access-log confidentiality not verified. |
| v5.0.0-16.3.1 | L2 | FAILED baseline control | Comprehensive auth/denial/security event and sensitive-read trail absent; SA-008. |
| v5.0.0-16.3.2 | L2 | FAILED baseline control | Comprehensive auth/denial/security event and sensitive-read trail absent; SA-008. |
| v5.0.0-16.3.3 | L2 | FAILED baseline control | Comprehensive auth/denial/security event and sensitive-read trail absent; SA-008. |
| v5.0.0-16.3.4 | L2 | PARTIAL | Error names and sanitized Mongo connection failures logged; no complete correlated event coverage/monitoring proof. |
| v5.0.0-16.4.1 | L2 | NOT VERIFIED | Actual log processors, access/tamper protection and separate durable sink not established. |
| v5.0.0-16.4.2 | L2 | NOT VERIFIED | Actual log processors, access/tamper protection and separate durable sink not established. |
| v5.0.0-16.4.3 | L2 | NOT VERIFIED | Actual log processors, access/tamper protection and separate durable sink not established. |
| v5.0.0-16.5.1 | L2 | VERIFIED (tested errors) | Generic API error handler hides input/URI/stack details; malformed/oversized/internal-error tests. |
| v5.0.0-16.5.2 | L2 | PARTIAL | DisconnectedDB503, bounded reads/ready, conditional failures tested; no proof over all multi-write/external-failure combinations. |
| v5.0.0-16.5.3 | L2 | PARTIAL | DisconnectedDB503, bounded reads/ready, conditional failures tested; no proof over all multi-write/external-failure combinations. |
| v5.0.0-17.1.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-17.2.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-17.2.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-17.2.3 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-17.2.4 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-17.3.1 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |
| v5.0.0-17.3.2 | L2 | NOT APPLICABLE (current feature set) | No such protocol/interpreter/feature: source inventory. Reassess if introduced; absence is not an assurance for future features. |

## Additional L3 evaluation for clinical/payroll risk

| Identifier | Assessment | Evidence / action |
|---|---|---|
| v5.0.0-6.3.3 (L3 extension) | FAILED | No hardware/phishing-resistant authentication; privileged MFA proposal SA-009. |
| v5.0.0-6.3.5 / 6.3.7 | FAILED | No suspicious-login/credential-change notification workflow; include in approved authentication and monitoring design. |
| v5.0.0-6.3.6 | FAILED | Recovery relies on email OTP; no claim of L3 recovery strength. |
| v5.0.0-6.3.8 | FAILED | Explicit registration enumeration and unequal login work; SA-011. |
| v5.0.0-8.3.2 | PARTIAL | Per-request active/version checks take effect immediately for implemented changes; verification-revocation pathway absent and other policy changes require review. |
| v5.0.0-14.2.6 | PARTIAL | Patient doctor projection and admin clinical minimization tested; payroll admin full-bank reveal/audit design remains. |
| v5.0.0-14.2.7 | FAILED | No approved automatic retention/deletion program; do not delete patient records blindly. |
| v5.0.0-14.2.8 | FAILED | Uploaded image/PDF metadata not stripped; review consent, utility and isolated processing. |
| v5.0.0-16.3.2 (L3 extension) | FAILED | Sensitive record-read audit trail absent; SA-008. |
| v5.0.0-3.4.7 / 3.4.8 | NOT VERIFIED / PARTIAL | CSP reporting pipeline absent; backend Helmet/browser ingress policies differ; full runtime verification required. |

L3 controls are risk-driven recommendations and assessed gaps, not a claim that the application meetsL2 orL3. Authentication redesign, durable logging, data lifecycle and provider changes require the reviewable proposals and owner decisions in residual-risks.md.
