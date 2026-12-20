# SP-20 · Frontend validation and edge cases

Stage 3 · 20 December 2026 · Synthetic hotel data only

## Reproduction and corrections

Codex reviewed the Stage 2 rules, inspected the Angular forms and state transitions, and ran failing tests before editing the implementation. The expanded baseline had 13 failing unit cases out of 52 and two failures in four new browser journeys. Several tests cover the same rule. These counts do not imply 15 distinct user-facing bugs.

| Evidence | Before | Correction |
| --- | --- | --- |
| Rooms → 203 → Maintenance → Shift handover | The task changed from Dirty to Ready even though the room was under maintenance. | Save the outcome and proof against the cleaning cycle. A maintenance transfer is displayed separately from a successful clean. |
| Shift handover → Close shift → enter 90071992547409.91 | The opening and expected values ended in .90. | Format whole rupees and the integer paise remainder separately. The next paise exceeds the safe integer range and is refused. |
| Reservation service boundary | The save path accepted invalid dates, missing or impossible times and an overlong name. | Validate actual calendar dates in YYYY-MM-DD format, arrival time, trimmed name, capacity, availability and integer total. |
| Session and property boundary | Stale cancellation or role changes could mutate the wrong state when invoked directly. | Check active desk role, original hotel and actor and ownership of selected objects before committing. |
| Room editor, cancellation, owner recount and payment services | Direct calls could bypass field lengths or supply an unknown room status. | Match the UI limits in the save paths and validate readiness against the available choices. |

The last three rows are programmatic frontend checks. Browser controls already constrain many of these inputs. No server authorization claim follows from these tests.

## Coverage

- Overview and Payments · Invalid amounts preserve totals and event count. A valid ₹1,200 cash settlement brings the drawer to ₹12,200 and reduces outstanding bills to ₹2,500.
- Reservations and Rooms · Zero, negative, fractional and over-capacity parties, empty names, an 80-character trimmed name, date boundaries, duplicate submissions and rate limits. Midnight is a valid hotel arrival time. Existing calendar and filter journeys run alongside these tests.
- Housekeeping and Shift handover · Dirty check-in, repeated checkout, readiness, maintenance, stale submissions, cash precision, recount reasons and repeated acknowledgements.
- Activity · Rejected writes leave no spurious activity. The maintenance reason remains available in the timeline.

[Service cases](../src/preview/core/validation.spec.ts) and [Chrome journeys](../preview-tests/validation.spec.ts) are repeatable with the preview server on port 4300. The preview uses a simulated day and in-memory state. This run excludes physical devices, live HTTP, persistence, authentication enforcement and concurrent database operations.

## Verification of 684f960

- `npx playwright test -c preview.config.ts --timeout=30000 --workers=2 --reporter=list` passed all 47 journeys in approximately one minute.
- `ng test --watch=false` passed 52 tests across seven files in 4.08 seconds.
- `ng build --configuration preview` completed in 10.183 seconds.
