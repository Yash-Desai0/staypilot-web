# SP-06 · Shift handover and reconciliation

20–21 December 2026 · Build, test, review and document · Angular `a0f70d3` · Spring Boot `391682c`

## Demonstration

Sign in as the demo owner. In Reservations, check in a guest and record ₹2,000.25 cash on a ₹3,150.50 stay. Select Shift handover. Enter ₹50 less than expected and confirm close. Acknowledge the cash item. Return to the bill, settle ₹1,150.25 via UPI and reopen the handover. Open the linked receipt. The original guest debt stays visible alongside the current ₹0 balance. The shortage remains ₹50.

Use Owner recount to enter the original expected amount with an explanation. Refresh. The variance now shows zero. The original count remains visible and the carried balance is flagged for review.

## What the checks established

| Story | Evidence |
| --- | --- |
| H04 | [Desktop and mobile journeys](../e2e/reservations.spec.ts) verified settlement and receipt lookup. Frozen items use stay IDs or cleaning cycle IDs. A later cleaning cycle appears separately. |
| H05 | Acknowledgement preserved the shortage. PostgreSQL tests denied staff recounts, mismatches and empty reasons. A matching owner recount retained the original count and opening cash. |
| H07 | [Concurrent requests](../e2e/payments.spec.ts) raced payment against close. The payment affected expected cash once. Stale or repeated closes returned 409. Fixed clocks checked the boundary before, at and after IST midnight. |
| R6 | [Angular regression tests](../src/shifts/handover.spec.ts) covered repeat confirmation, invalid counts, stale refresh and draft clearing when the shift changes. |

The first desktop run opened at ₹0. The subsequent phone run used the same property with ₹1,950.25 carried forward. Their next openings were ₹1,950.25 and ₹3,900.50 respectively. Both used synthetic records. Chrome viewport sizes were 1366×850 and 360×850. Physical devices were outside this check.

## Engineering and Codex evidence

Codex inspected the plan and payment ledger, introduced Flyway V5, extracted shared hotel locking and added guarded handover controls. Shift close freezes the count and outstanding items and opens the next drawer in one transaction. Review events are separate. Cleaning cycles currently follow room readiness edits. Checkout and housekeeping assignment are planned for SP-07.

Initial browser assertions found the minus sign after the currency symbol. Correcting the shared currency formatter produced -₹50. The final run passed 18 Spring tests, 67 Angular tests, 12 integrated browser tests and 4 targeted preview checks. Both screenshots were visually reviewed. Capture with CAPTURE_EVIDENCE=yes. Local screenshots stay outside Git.

Use the configured local PostgreSQL demo and Node 24. In frontend run `npm test -- --watch=false` and `npm run build`. In backend run `mvnw.cmd -B -ntp -o clean verify` with cached dependencies. In frontend run `npx playwright test --reporter=list`. With the preview running, use `npx playwright test handover.spec.ts demo.spec.ts -c preview.config.ts --workers=1`. The integrated suite creates a fresh local test schema. Only affected preview journeys were repeated. Exact model settings, token totals and credit telemetry were unavailable.
