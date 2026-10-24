# Completed appointments and consultation earnings

The database review found four completed legacy appointments without saved consultation fees. One already had a USD 20 payment record; three had no credit. The completion helper intentionally avoids inventing an unknown price, so those three were absent from both hospital revenue and doctor earnings. Three active legacy bookings also had no saved fee.

The owner explicitly chose the current administrator-set fees for the missing historical prices: Richard James USD 50, Christopher Lee USD 40 and Jennifer Garcia USD 50. The reviewed repair added USD 140 once and preserved the existing payment. Verification found hospital revenue of USD 160, comprising Richard James USD 50, Christopher Lee USD 40 and Jennifer Garcia USD 70. The three active legacy bookings received saved fees for future completion. Re-running the dry-run found no remaining repair candidates. Existing USD values were not converted to LKR.

Each repaired price records its source, timestamp, administrator and repair-plan hash. The repair utility skips all existing payment history, including refunded records, and uses the same unique-credit helper as normal completion. New bookings and newly generated local sample bookings now save fee provenance. Sample completed consultations receive their earnings credits during isolated local seeding.

The hospital overview, salary dashboard and doctor dashboard previously fetched their totals only when mounted. They now refresh when the tab becomes visible or gains focus, and every 30 seconds while visible. An in-flight request is shared so slow responses do not create a polling backlog. The hospital overview labels its amount **Total Hospital Revenue**. The values come from the server ledger rather than a browser-side multiplication of appointment counts by current fees.

## Maintenance command

`backend/scripts/reconcileAppointmentEarnings.js` is read-only by default. It connects without automatic indexes, collection creation or startup migrations. A dry-run reports a plan hash and the proposed count and amount. `--include-active` also proposes missing fee snapshots for pending/confirmed bookings, without creating earnings for them.

Applying requires `--apply`, the exact reviewed `--expected-plan` hash and an active administrator's `--actor-email`. A changed plan is rejected. Never apply current prices to historical bookings without the owner's confirmation. Keep any detailed plan output and financial backups outside version control. Connecting a bank, converting currencies and sending salaries are separate from this earnings repair.

## Verification

Database verification preserved the original ledger entry and found every completed appointment represented in payment history. Unit and integration tests cover immutable booked prices, duplicate prevention, preservation of received/refunded history, fee-plan changes, active-booking snapshots, per-doctor attribution and hospital totals. Dashboard tests cover focus refresh, visible-page polling, hidden/unmounted pages and coalescing slow requests. The real API browser workflow completes a booking as its doctor and checks the already-open admin revenue view plus the doctor earnings view on desktop and mobile.

The expanded browser suite initially exhausted a shared localhost rate-limit bucket when both device projects ran together quickly. The workflow runner now creates a fresh disposable environment for each spec/device pair, retaining every project, test and skipped/flaky-result check. Production rate limits remain enforced.
