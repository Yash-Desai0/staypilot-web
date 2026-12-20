# SP-19 · Responsive UI review

Stage 3 · Build and test · 20 December 2026 · Synthetic Angular preview

## Findings and changes

| Observation | Change | Repeatable check |
| --- | --- | --- |
| At 1024px the document fit but Chrome reported only 4.96% of the first Check in button visible inside the grid. | Observe the inner reservation panel. Below 860px reuse the stay list and short calendar. Wider panels use AG Grid. | Open Reservations at 1024px, collapse the sidebar and resize to 1366px. The complete action must remain reachable. |
| Mobile menu focus stayed outside the navigation. | Focus the first module, make the underlying header and content inert, add a close control and restore focus on Escape. Clear menu state across the desktop breakpoint. | Open the menu at 360px. Press Escape, reopen and resize to desktop. Check focus and backdrop removal. |
| Long confirmation text pushed Dismiss to a separate row. A single result read “1 stays”. | Wrap the message alongside its control and use singular counts. Allow active filters and view controls to wrap. | Reserve room 304 with an 80-character name, filter and clear at 320px. |
| Short landscape windows leave limited space for navigation and forms. | Keep sidebar items from shrinking and bound compact flyouts. Preserve scrollable form bodies. | Check filter and reservation actions at 740 × 340. |

## Scope and methods

Codex reviewed the existing components and layout rules, captured Chrome screenshots and ran [responsive regression checks](../preview-tests/responsive.spec.ts). The first five page-width checks alone missed the clipped grid action. Both additional baseline tests failed before the fixes. During development the mobile focus return targeted the Angular button component. Reading its native element restored navigation.

The new route sweep covers Overview, Reservations, Rooms, Payments, Shift handover, Housekeeping and Activity at 320, 390, 851, 1024 and 1440 pixels. The [existing layout suite](../preview-tests/layout.spec.ts) also covers 360, 768 and 1366 pixels. Set CAPTURE_PREVIEW=1 to save local screenshots outside Git.

Scope is limited to Chrome viewport simulation and synthetic records. Physical devices, other browser engines, screen readers, live API states and a full accessibility conformance assessment remain outside this check.

## Verified results for 9c018e8

- `npx playwright test -c preview.config.ts --workers=2 --timeout=30000` passed 36 journeys in 46.8 seconds, including eight new responsive checks.
- `ng test --watch=false` passed 19 unit tests.
- `ng build --configuration preview` succeeded in 9.170 seconds.
