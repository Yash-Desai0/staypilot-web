# SP-24 · Reservations and room management

20 December 2026 · Build, test, review and document · Angular `0969500` and Spring Boot `3cda60d`

## H01 and H02

The authenticated desk uses real Spring sessions and PostgreSQL. The synthetic preview stays independent. Both entry points use [calendar calculations](../src/shared/calendar.ts) for room grouping, clipping and same-day turnover. The integrated [calendar](../src/reservations/calendar.ts) uses room IDs and displays seven days on wide screens or three on narrow screens.

The hotel stays endpoint accepts optional `days` from 1 to 7, defaulting to 1. One bounded hotel query includes departures on the first day and arrivals on the last. A departure appears in the daily list without blocking the next night. Room availability still comes from the server for the requested party and dates. Selecting + rechecks a single night. Use the date fields and room card for a longer stay.

## Walkthrough

1. Sign in as the demo owner, choose Ahmedabad Central and navigate the calendar. Search by number, filter by readiness and clear both filters.
2. Edit a vacant room to ₹3,150.50 and maintenance. Confirm its booking control is unavailable. Set it to needs cleaning.
3. Reserve tonight, inspect the guest bar and cancel with a reason. Verify that the night reopens.
4. Book again and verify check-in is blocked. Mark the room ready, check in and reload. The room remains occupied and unavailable.
5. Switch to Surat Riverside. Confirm the same room number is free and the first hotel's stay is absent.

## Codex evidence

Codex reviewed the API and preview, extracted shared date logic, extended the scoped SQL query and ran [browser journeys](../e2e/reservations.spec.ts). The first preview run encountered a stale Vite overlay. Restarting the local preview resolved it. A readiness selector was corrected to target the accessible combobox.

Screenshot inspection exposed a guest bar wrapping below its room. A new browser assertion failed before the CSS fix. The grid now pins every cell to its room row and the test compares the vertical centers.

| Check | Result |
| --- | --- |
| Spring Boot tests with PostgreSQL | 11 passed |
| Angular tests including leap day and turnover | 61 passed |
| Production build and clean JAR packaging | Passed |
| Integrated Chrome suite including 1366×850 and 360×850 | 11 passed |
| Targeted synthetic calendar and Room 204 checks | 7 passed |

Run `mvnw.cmd -B -ntp -o test` in backend with cached dependencies and local database configuration. In frontend run `npm test -- --watch=false` and `npm run build`. Package the JAR from backend with `mvnw.cmd -B -ntp -o clean package -DskipTests`. Run `npx playwright test` in frontend. For preview checks use `npx playwright test calendar.spec.ts demo.spec.ts -c preview.config.ts --workers=1`.

Use a disposable local database. The integrated suite generates a separate staypilot_e2e schema per run because checked-in stays persist. Schemas remain until the test database is retired. Screenshots with CAPTURE_EVIDENCE=yes stay outside Git. Mobile means Chrome viewport emulation. Checkout and housekeeping automation belong to SP-07. Model, reasoning effort, token totals and credit usage were unavailable.
