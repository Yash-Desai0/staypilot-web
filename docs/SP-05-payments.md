# SP-05 · Payments and guest billing

20 December 2026 · Build, test, review and document · Angular `b59f674` and Spring Boot `081a954`

## H03 · Safe payment retries

Owners and receptionists can open View bill from an in-house stay or its calendar details. The bill uses the captured nightly rate and booked nights. Enter an amount, choose Cash or UPI, review the resulting balance and confirm. The desk records a payment already received. No money is transferred. Receipts are payment records, not tax invoices.

The [payment client](../src/billing/payment-api.ts) sends one request key per reviewed payment. The [bill component](../src/billing/guest-bill.ts) keeps the same key and payload on an uncertain response, prevents double submission and preserves drafts on reconciliation errors. Pending keys are held in memory. After leaving the bill, check history before recording another payment.

The server checks membership, locks the hotel, resolves replays and locks the requested stay. It validates positive integer paise against the unpaid balance. A hotel-wide unique index protects UPI references ignoring case. The first payment opens a shift if needed. Each accepted payment commits one receipt, a hotel event and a shift revision together. The original receipt retains its post-payment balance. Shift close and reconciliation follow in SP-06.

## Verification

Codex inspected contracts, implemented Flyway V4, reviewed the Angular and Spring changes and ran PostgreSQL, Angular and Playwright checks. A mobile screenshot showed unnecessary disabled filters. Hiding them during billing brought the balance higher on the screen.

| Check | Result |
| --- | --- |
| Spring Boot with PostgreSQL | 14 passed including invalid amounts, reference reuse and replay after settlement |
| Angular | 64 passed including lost response, double click and draft recovery |
| Integrated Chrome | 12 passed including [concurrent writes](../e2e/payments.spec.ts), hotel isolation and [both layouts](../e2e/reservations.spec.ts) |
| Targeted billing preview | 3 passed |
| Production Angular and clean JAR package | Passed |

At 1366×850 and 360×850, reserve and check in, open a ₹3,150.50 bill, reject ₹3,150.51, record ₹2,000.25 cash and settle ₹1,150.25 via UPI. After reload both receipts remain. The cash receipt shows ₹1,150.25 and the UPI receipt shows zero. Simultaneous same-key requests returned 201 and 200 with identical receipts. Competing final payments returned 201 and 422.

## Repeat

Use the local disposable PostgreSQL setup and cached dependencies. Run `mvnw.cmd -B -ntp -o test` in backend. Run `npm test -- --watch=false` and `npm run build` in frontend. Package with `mvnw.cmd -B -ntp -o clean package -DskipTests` in backend. Run `npx playwright test` in frontend. With the preview running, use `npx playwright test billing.spec.ts -c preview.config.ts`. The integrated suite uses a fresh test schema. CAPTURE_EVIDENCE=yes saves synthetic screenshots outside Git.

Mobile coverage used Chrome viewport emulation. Only the relevant preview suite was repeated. Exact model, effort, token and credit telemetry were unavailable.
