# EC4307 demonstration plan — target 4 minutes 30 seconds

This is a rehearsal script, not evidence that a recording or student presentation has happened. Keep the camera enabled throughout the actual recording, and keep the final video at or below five minutes as required by the supplied rubric. The student's index/name have not yet been supplied; replace those fields only with verified details.

## Safe preparation

Use the isolated loopback QA setup in [README](../../README.md). It creates only synthetic accounts and an ephemeral MongoDB database. Never demonstrate destructive CRUD against the deployed site or the production `medibook` database. Keep the two local server terminals running during the demonstration; restarting the QA fixture server deliberately resets its test database.

Have these ready: the public Contact page, administrator Messages page, [database ERD](database-design-review.md), actual [CRUD evidence](crud-verification.md), repository and README. Rehearse the full sequence once. Use a new subject such as `EC4307 support enquiry — INDEX` and a clearly synthetic `example.test` email. Do not open real environment files, cookies, tokens, banking details, patient records or confidential messages on camera.

## Timed script

| Time | Action on screen | Explain in your own words |
| --- | --- | --- |
| 0:00–0:25 | Camera on; introduce verified name/index, MedNexus and EC4307 | “This is my healthcare appointment project. React handles the interface, Express handles API requests, and Mongoose works with MongoDB.” State AI assistance honestly where institution rules require it. |
| 0:25–0:55 | Brief homepage and role navigation; identify the support-enquiry module | Patients, doctors and administrators have different permissions. The selected CRUD entity is an existing nonclinical support enquiry, not clinical/financial history. |
| 0:55–1:35 | Contact form: enter a synthetic name/email/subject/message and submit | Required fields and email/message constraints are checked in the browser and API. Show the actual success response and the new enquiry in the admin inbox. |
| 1:35–2:10 | Search the enquiry by subject/email; change status filter and sort order; View enquiry | Read operations obtain saved records from the backend. Explain newest/oldest/subject order and the detail view. |
| 2:10–2:45 | Open details, change processing status from new to resolved, Save status, refresh | The existing record's permitted status is updated. Its ObjectId and original visitor message stay unchanged. Refresh to show persistence. |
| 2:45–3:15 | Delete enquiry: dismiss confirmation once; then confirm and refresh | Dismissing leaves the record intact. Confirming sends the administrator-only DELETE request and physically removes that support document. Cancellation/deactivation elsewhere is not being counted as this Delete. |
| 3:15–3:45 | Show the saved MongoDB before/after evidence and ERD/model | Explain `_id`, ObjectId references, the standalone enquiry model, and why the deleted document is absent from MongoDB rather than only hidden by React. |
| 3:45–4:10 | Show one invalid form input; switch to a mobile viewport and use navigation | Demonstrate visible validation and usable controls. Show one authorization rejection using prepared synthetic evidence; do not improvise attempts against production. |
| 4:10–4:30 | Show source folders, README, real test summary and GitHub | Summarize what was tested and what remains limited. Payouts are requests, not connected bank transfers. End by 4:30, leaving thirty seconds of margin. |

The browser automation proves software behavior; it does not replace the student's explanation or a camera-on recording. If a local service is unavailable, fix/restart the isolated environment and rehearse again. Do not substitute mocked responses or edit a failed run into an apparently successful live workflow.

## Likely evaluator questions

| Question | Answer to understand and demonstrate |
| --- | --- |
| What are the four CRUD operations? | Create a document, read saved documents, update permitted fields, and physically delete the selected support document. Point to the exact route/model calls in the CRUD guide. |
| Why not count appointment cancellation as Delete? | It changes a status and preserves the document. This project retains appointment, clinical and financial history for consistency. |
| What does React do? | Components render state; form events call the API; state updates after successful responses. Refresh causes fresh reads of persisted data. |
| What does Express do? | It routes HTTP requests through validation, authentication, authorization and controller logic before sending JSON/status codes. |
| How do MongoDB and Mongoose differ? | MongoDB stores BSON documents; Mongoose supplies application schemas, validation and query/model APIs. |
| Are ObjectId references SQL foreign keys? | No. They are reference values; route rules enforce relationships and access. Explain the actual indexes and the Doctor/User uniqueness limitation. |
| How does authentication work? | A signed session cookie is HttpOnly and Secure in production. Middleware verifies the signature, active account and token version; role checks restrict admin operations. |
| Why validate on the server as well? | Browser validation can be bypassed. The API rejects invalid identifiers, unsupported statuses and malformed values independently. |
| What prevents accidental deletion? | Visible confirmation, administrator authorization, validated ID, targeted deletion and failure handling that preserves the UI record when the request fails. |
| What proves persistence? | Direct queries against the disposable MongoDB collection plus reload checks; component mocks alone do not prove it. |
| How is the project deployed? | Vercel serves the frontend and proxies `/api` to Render. Render runs the Express backend; only the backend connects to Atlas. This local evaluation did not deploy changes. |
| What did AI assistance contribute? | Describe the actual assistance with audit, code fixes, test design and draft documentation. Do not claim sole unaided authorship or conceal assistance. Review and explain every submitted change yourself. |

## Recording checklist

- Verify identity/index and institutional disclosure requirements.
- Record a genuine rehearsal with camera visible; inspect audio and readability.
- Check actual duration, not just the script's planned time.
- Remove sensitive tabs and desktop notifications before recording.
- Name the submission file using the verified index and official naming convention.
- Keep raw successful test evidence and do not fabricate screenshots or database results.
