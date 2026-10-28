# EC4307 submission checklist

The requirements below are taken from the rubric supplied by the user. The stated deadline is **31 October 2026**. Confirm the institution's submission time/time zone and designated Google Sheet directly; neither was independently supplied here.

This evaluation folder is a supporting evidence pack. It is not, by itself, a camera-on video or an exported report proven to be at most ten pages.

## Required items and evidence status

| Requirement | Evidence / action |
| --- | --- |
| Complete CRUD on a suitable main entity | See [CRUD verification](crud-verification.md); lift the provisional cap only after the real UI and MongoDB evidence passes. The evaluator decides whether the transparently identified support-enquiry entity satisfies their “main entity” interpretation. |
| Persistent database storage | Use direct disposable MongoDB snapshots and browser reload checks; do not count mocked component tests. |
| Search, filter and sort | Demonstrate the actual admin enquiry controls and retained original details. |
| Validation/error handling | Show required/invalid input, invalid IDs, unauthorized deletion and failure recovery evidence. |
| Database design and ERD | [Model-derived database review](database-design-review.md). Inspect Mermaid rendering before export. |
| Mobile usability | Use real desktop/mobile browser evidence, not a claim based only on CSS classes. |
| README/setup/repository | [README](../../README.md); repository is [msajath/MedNexus](https://github.com/msajath/MedNexus). Local evaluation fixes are not automatically pushed. |
| Interface screenshots | Use actual synthetic-data captures from `evidence/`. Check each for readability and privacy before inserting it into the report. |
| Report ≤10 pages | **Not verified:** produce/export the final report and inspect its actual page count. The outline below is not a page-count certificate. |
| Video ≤5 minutes | **Not verified:** record and inspect actual duration. [4:30 rehearsal plan](demo-script.md). |
| Camera enabled | **Not verified:** the student must record with the camera visibly enabled. |
| Correct student index/name | **Awaiting user:** no verified academic identity was found in the project. Do not infer it from a Git author name/email. |
| Filenames contain the correct index | **Awaiting identity and official convention.** Proposed examples only: `INDEX_EC4307_Report.pdf`, `INDEX_EC4307_Demo.mp4`. Replace INDEX; confirm whether the institution requires another exact format. |
| Repository link submitted to Google Sheet | **Not submitted:** the designated Sheet link and row/student identity were not supplied. Do not check this box merely because a repository exists. |
| Academic integrity | Student review, genuine understanding and institution-appropriate AI disclosure are required. No similarity or AI-detection outcome is guaranteed. |

## Report structure with a ten-page budget

Use this allocation to draft the final report. Keep the cover, figures and references inside the institution's ten-page rule unless the official instructions explicitly exclude them. A compact layout is preferable to shrinking text until it becomes unreadable.

| Page | Content |
| --- | --- |
| 1 | Cover: MedNexus, EC4307, verified student name/index, institution/programme only when supplied, date. |
| 2 | Problem statement, objectives, intended public/patient/doctor/admin users and scope. |
| 3 | Actual functional requirements and role/feature inventory. Distinguish implemented features from limitations. |
| 4 | Architecture: React/Vite browser → same-origin `/api` proxy → Express middleware/routes → Mongoose → MongoDB. Mention Vercel/Render without claiming this local patch was deployed. |
| 5 | Correct ERD and key design choices: references, embedded arrays, uniqueness, history retention and the standalone support entity. |
| 6 | Main CRUD trace with exact UI pages, endpoint verbs, database operations and authorization. |
| 7 | A readable 2×2 set of genuine Create/Read/Update/Delete screenshots, with captions identifying the synthetic workflow and device. |
| 8 | Validation, error handling, authentication/roles and privacy; discuss real limitations without a blanket “fully secure” claim. |
| 9 | Actual dated test results, MongoDB/reload evidence, coverage/build/audit outcomes, skipped/unverified checks clearly separated. |
| 10 | Conclusion, remaining limitations, references and the student's accurate AI-assistance disclosure. |

References should cite actual project source and official technology documentation used. The supplied rubric is the marking authority; do not replace it with a generic rubric. Do not invent academic references, an institution name, student details or test results.

## Screenshot selection guidance

Use the post-fix desktop CRUD screenshots for the report's four-operation grid. Use a mobile inbox/navigation screenshot only if it remains legible at report size. The baseline `before-create.png` and `before-inbox.png` demonstrate the initial state and should not be presented as post-fix success.

Captions should state the operation, synthetic record subject/ID where useful, and the corresponding persisted database result. A successful toast alone is not database evidence. Avoid screenshots of real Atlas records, secrets, email reset codes, cookies or bank accounts.

## Final manual checks before submission

- Review the before/after marks table and actual pass/fail evidence.
- Rehearse and explain the selected entity's code yourself.
- Export the report; count pages and check diagram/screenshot rendering.
- Record the video with camera/audio; check duration and privacy.
- Replace all identity placeholders with verified details and check filenames.
- Use the designated Google Sheet to submit the correct repository link.
- Review local code changes before any separately authorized commit/push.
- Complete submission before the institution's stated deadline; this audit does not submit anything automatically.
