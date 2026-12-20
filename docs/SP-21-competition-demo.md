# SP-21 · Room 204 competition walkthrough

20 December 2026 · Build, test and document · Frontend commit `9af92ee`

[Launch Room 204](http://127.0.0.1:4300/overview?demo=204) with the preview server running on port 4300. Use one tab throughout. Reload the link to restart. Each device has independent synthetic state in memory. The standard preview retains its own filters.

## Three-minute rehearsal

These are target timings. Follow the guide above each page.

1. **0–45 seconds** — As Owner at Cedar House, open Payments. Record ₹2,000 cash against Mohan Shah’s ₹3,200 bill. Confirm. In Shift handover close shift 2 with ₹1,950 counted. The drawer started empty, so it is ₹50 short.
2. **45–90 seconds** — In Payments record ₹1,200 via UPI with reference `DEMO204`. Confirm. Return to Shift handover. The locked ₹1,200 due has been settled. Open receipt SP-1-0002, select Done and acknowledge the handover. The cash shortage remains ₹50 because the second payment was digital.
3. **90–135 seconds** — Check Mohan out in Payments. Under Arrivals in Overview, Ketan Mehta has Cleaning in place of Check in. Open Cleaning and switch to Housekeeping from the profile menu. Mark urgent room 204 ready and confirm if prompted. Switch back to Owner and confirm Ketan’s check-in.
4. **135–180 seconds** — Review readiness and check-in in Activity. Switch to Lakeview Inn and verify its room 204 is available. Return to Cedar House and verify occupancy. Reopen the handover to show the settled guest balance and unresolved drawer shortage.

## Codex evidence

Codex used repository inspection, Angular components and signals, Playwright, unit tests and a preview build. The guide reads the existing workflow state. The shared receipt dialog exposes the payment from handover. No backend changes or new dependencies.

| Check | Result |
| --- | --- |
| `npx playwright test demo.spec.ts -c preview.config.ts` | Both journeys passed at 360×850 and 1366×850. No page errors or API requests observed. |
| `npx playwright test -c preview.config.ts --workers=2 --timeout=30000 --reporter=list` | 49 passed including both journeys |
| `ng test --watch=false` | 52 passed across seven files |
| `ng build --configuration preview` | Passed, output in `dist/preview` |

Run from the frontend directory with the local Angular CLI. Set `CAPTURE_PREVIEW=1` for focused screenshots. Browser widths simulate mobile and desktop layouts. Physical devices and cross-device synchronization were outside this check.

Focused journeys preceded one full regression run. Exact model, effort, token and credit telemetry were unavailable.
