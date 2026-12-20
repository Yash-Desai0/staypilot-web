# SP-14 · Reservation calendar and room management

## Stage 3 · Codex evidence

20 December 2026 · Frontend branch feature/SP-14-reservation-calendar · Implementation cf502b4

The request was to extend the dummy-data preview for desktop and mobile using shared Angular controls. Codex inspected the local plan and existing preview, implemented the features, reviewed Chrome screenshots and ran the checks below. This ticket builds on SP-13. No backend, dependency or database changes were required.

## Decisions and walkthrough

- Start npm run preview. In Reservations choose Calendar. The simulated hotel day is 22 December 2026. The calendar uses seven dates on desktop and three up to 850 px. Navigate by date, filter by room type or choose Today.
- Select the plus for room 304 on 22 December, choose departure on 24 December and enter a synthetic guest. Two nights cost ₹5,000. The 24th stays available. Select the bar and cancel with a reason. Both nights reopen.
- Open Rooms as Owner and edit 102. Changing the rate to ₹5,199.95 leaves the existing ₹4,600 booking unchanged. Review the reason in Activity. Occupied rooms cannot change readiness. Maintenance is blocked while a confirmed stay exists. The demo models maintenance as indefinite until cleared.
- Room management covers the existing inventory. Rates are integer paise. The room type filter, inputs, buttons, currency pipe and stay actions are shared. The calendar and booking form share the same overlap rule. Refresh restores the synthetic stays and rates.

## Verification

| Check | Local result |
| --- | --- |
| npx playwright test -c preview.config.ts --workers=2 | 16 passed in 21.5 s |
| ng test --watch=false | 6 passed across two files |
| ng build --configuration preview | Passed |

The initial browser run passed 13 of 15 checks. Two selectors matched unrelated controls. The final tests target the readiness dialog and status dropdown explicitly and include a new mobile rate validation and cleaning privacy journey. Unit tests cover leap days, year changes, adjacent dates, cancellation, checkout and clipping.

See [browser journeys](../preview-tests/calendar.spec.ts) and [date tests](../src/preview/utils/calendar.spec.ts). Local screenshots were captured with CAPTURE_PREVIEW=1. These are simulated viewport checks using local Chrome. Physical devices, live hotel data, concurrent requests and server authorization were outside this UI review.
