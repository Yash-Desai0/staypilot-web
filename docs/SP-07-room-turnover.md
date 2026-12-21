# SP-07 · Checkout, housekeeping and activity

21 December 2026 · Build, test, review and document · Backend `d70821d`

## Room turnover

From Reservations, open an in-house guest bill. Settle the balance, choose Check out and confirm. The server locks the property and stay, checks the version and recomputes the balance. It saves checkout, dirty readiness, a cleaning cycle and audit events in the same transaction. A repeat checkout cannot create another task.

The cleaning queue shows rooms by next confirmed arrival. An arrival within one hour is urgent. The time indicator updates every 15 seconds for loaded records. Refresh after another staff member changes a reservation or room. Cleaning requires two actions, Mark ready and Confirm ready. A stale version, closed cycle or maintenance hold prevents completion. The handover uses the task ID so a later cycle cannot reopen an earlier item.

Owners can open Housekeeping and Activity log. Reception can read desk events but cannot mark rooms ready. Cleaners receive only task ID, room number, readiness, next arrival and version. Their confirmation includes the event number. They cannot browse the activity feed. Activity search applies to loaded events and Load older events uses an exclusive cursor.

## Codex evidence

Codex reviewed the permission matrix, extended the existing Spring and PostgreSQL transactions, implemented Flyway V6 and connected the Angular guest bill and desk views. The first backend run exposed a login collision in the SP-06 test fixture. A fixed prefix now keeps the test receptionist distinct from the owner.

- H06 · [Boundary tests](../src/operations/operations.spec.ts) cover 61, 60 and zero minutes, a missing arrival and retry after failure. [Integrated journeys](../e2e/reservations.spec.ts) reject unpaid and duplicate checkout, prevent check-in while dirty and verify successful room reuse after readiness.
- H08 · Separate desk and cleaner browser contexts exercise both layouts. The cleaner response is checked against the five permitted fields. Tests verify two taps, confirmation persisted across sessions, receipt-free cleaning screens and resolution of the previous handover.

## Reproduction

Use the project Node 24 runtime and local disposable PostgreSQL configuration. From frontend run `npm test -- --watch=false` and `npm run build`. With cached dependencies run `mvnw.cmd -B -ntp -o clean verify` in backend. Return to frontend and run `npx playwright test --timeout=75000 --reporter=list`. Set CAPTURE_EVIDENCE=yes to keep screenshots under the ignored private-evidence directory. The suite creates a fresh local schema. No external service or customer data is used.


## Verification · frontend 43bc1a4

The first browser run passed 11 of 12 journeys. At 360px an earlier success notification intercepted Confirm check-in. Opening a new desk form now clears obsolete successes and preserves queued errors. The rerun used ordinary clicks. Success notices may still temporarily overlay activity rows until dismissed.

All 20 backend tests, 70 Angular tests and 12 browser journeys passed. The production build succeeded. Playwright exercised desktop and mobile viewport widths of 1366 and 360 pixels on a desktop browser. Physical devices were not tested. Screenshots remain local under private-evidence. Model, effort, tokens and credits were unavailable for this entry.
