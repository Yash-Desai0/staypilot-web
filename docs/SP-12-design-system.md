# SP-12 · Responsive preview theme

Stage 3 design review on enhancement/SP-12-design-system builds on the SP-11 dummy-data entry point. The goal is to make arrivals, departures, balances and room readiness easy to compare on desktop and mobile.

The preview pairs navy navigation and royal blue actions with white panels on slate. Status labels accompany color. Select a numbered room on the overview to filter Rooms by its current state. Show all rooms clears the filter.

## Verification

Run npx playwright test -c preview.config.ts with the SP-11 setup. Local Chrome passed seven tests, covering the three existing desk workflows, room filtering and navigation through seven screens at 360, 768 and 1366 CSS pixels. The navigation checks asserted no page-level horizontal overflow or /api/ requests. CAPTURE_PREVIEW=1 writes local screenshots to the workspace .tools folder. Desktop and phone overview captures and the mobile reservations list informed spacing review.

These are browser simulations using sample data. Physical devices and live integrations remain untested.
