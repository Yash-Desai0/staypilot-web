# SP-11 · Frontend design review

Review the planned desk, payments, shift and housekeeping flow before adding more API endpoints. This ticket branches from develop. Its Angular entry point uses synthetic records in memory and does not import the real application. No credentials are needed. The role picker simulates views only. Reloading restores both hotels to 22 December 2026.

## Run

Use Node 24 and install locked packages with npm ci on a clean checkout. Run npm run preview and open http://127.0.0.1:4300. The normal start script launches the API-backed application instead. Use npx playwright test -c preview.config.ts for the isolated preview checks.

## Review path

1. Compare Cedar House and Lakeview Inn as Owner.
2. Open Departures, collect ₹1,200 from Mohan Shah, then check him out.
3. Switch to Housekeeping and mark room 101 ready. Switch back to Owner.
4. Compare the previous shift with current balances. Acknowledge an item and try an owner recount of ₹8,000 with a reason.
5. Check a new reservation for room 304 and try an overpayment after check-in.

## Stage 3 evidence

Codex used local Git branch checks, Angular builds, Playwright and desktop and 360 px browser captures. The first runs exposed ambiguous guest selection, an occupied room awaiting checkout and stale details in a closed dialog. Tests now select the intended guest and check room readiness, cross-hotel clearing and cash comparison. Three Chrome journeys passed after corrections. The normal Angular build passed separately.

The preview retains only the latest shift comparison. Authentication, data isolation, concurrency, payment retries and audit persistence require backend verification. This review does not certify SP-04 through SP-07.
