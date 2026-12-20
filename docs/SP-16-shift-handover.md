# SP-16 · Shift handover

Stage 3 · Build · 20 December 2026 · Frontend preview · 2efdd7d

## Review walkthrough

Open /shift-handover at Cedar House. The previous shift counted ₹7,800 against ₹8,000 expected. Diya’s ₹3,200 balance now shows Settled with its receipt ID. Room 103 still needs cleaning. Acknowledge one item and verify the status stays unchanged.

Close shift 2 with ₹11,000.25. The preview shows a ₹0.25 surplus and carries the actual count into shift 3. Select shift 1 again. As Owner, recount ₹8,000 with a reason. The original ₹7,800 and current ₹11,000.25 remain visible. Review carry-forward separately.

## Acceptance and implementation

- R4 · [Shift service](../src/preview/core/handover.service.ts) checks the hotel, role, shift, receipt count and local revision. Closing freezes the count and open tasks before moving to the next drawer.
- R5 · [Comparison](../src/preview/features/handover.ts) pairs stays by ID and cleaning tasks by room and cycle. A later cleaning request cannot reopen an old task. Acknowledgements and owner explanations live outside the frozen data.
- The shared controls, filters, currency pipe and action dialog serve both layouts. Browser time is displayed in IST. The first shift uses a seeded time. Reloading discards changes.

## Codex evidence

Codex inspected the coordination plan, traced billing and room updates, implemented the Angular preview, and reviewed 360 and 1366 pixel screenshots. [Unit checks](../src/preview/core/handover.service.spec.ts) cover repeated submissions, stale data, access, recounts and room cycles. [Browser journeys](../preview-tests/handover.spec.ts) cover historical review, acknowledgement, count precision and cash carry-forward without /api/ calls.

- `ng test --watch=false` passed 16 tests. `ng build --configuration preview` succeeded.
- The first browser run passed 24 of 25. A reservation test retried Cancel while the first dialog was open. [The test](../preview-tests/workspace.spec.ts) now waits for visibility before Escape and dismissal before clicking again.

This evidence covers synthetic single-browser state. Server authorization, database concurrency, physical devices and the 60-second staff usability goal remain unverified.

The final run of `npx playwright test -c preview.config.ts --workers=2 --timeout=30000` passed all 25 journeys in 28.3 seconds. Set CAPTURE_PREVIEW=1 for local screenshots.
