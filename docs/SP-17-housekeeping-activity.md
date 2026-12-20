# SP-17 · Housekeeping and activity

Stage 3 · Build · 20 December 2026 · Synthetic frontend

## Acceptance walkthrough

Open /housekeeping in Cedar House. The demo clock starts at 14:00 IST on each page load and advances with elapsed time. Room 103 has an arrival at 14:30. Room 203 has no arrival today. Select Urgent, mark 103 ready and return to All tasks. Only 203 should remain. Optional confirmation is under Preferences.

Open /activity as Owner and filter by Housekeeping. Check the room number, shift, actor and time. Clear filters to bring back the sample payment and shift closure. Switch to Housekeeping and finish 203. My confirmations should include the cleaner’s action and exclude the owner’s.

## Decisions and coverage

- R2 · The [cleaning queue](../src/preview/features/housekeeping.ts) evaluates arrivals against the demo clock every 15 seconds. A room remains urgent after its arrival time until the reservation is cancelled or the room becomes ready. The queue uses room order with a separate urgent view.
- R5 · [Room completion](../src/preview/core/hotel.store.ts) checks role, hotel and current state before recording one event and updating the handover. Room readiness and confirmation history are separate.
- [Activity](../src/preview/features/activity.ts) displays structured entries newest first, 20 at a time. Owners see all events at the selected hotel. Receptionists see front desk, billing and handover history. Housekeeping sees its own confirmations on the task screen. Each role represents one synthetic user per hotel.
- Codex traced existing routes, reused the shared filter drawer, action buttons, tooltip and confirmation preferences, and added [unit checks](../src/preview/utils/operations.spec.ts) and [browser journeys](../preview-tests/operations.spec.ts).

The in-memory preview resets on reload. This is a single simulated business day. It does not provide durable audit storage, independent staff identities or server-side authorization.

## Verification

Implementation 0b40249. Codex reviewed local Chrome captures at 360 and 1366 pixels, removed an unwanted clock background, and verified the mobile activity timeline. The first browser run passed 25 of 27. Two selectors depended on the old room grid and hidden help copy. Updated checks target task cards and the visible Mark ready button. A further role check initially missed the sidebar count, so the locator now accepts the dynamic count.

The Angular command `ng test --watch=false` passed 19 tests. The UI journeys check for unexpected /api/ requests, horizontal overflow, cross-hotel event leakage and restricted actions. Set CAPTURE_PREVIEW=1 for local desktop and phone captures. Physical devices were not tested.

The preview build passed with `ng build --configuration preview`. The final run of `npx playwright test -c preview.config.ts --workers=2 --timeout=30000` passed 28 of 28 in 38.9 seconds.
