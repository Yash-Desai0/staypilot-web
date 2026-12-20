# SP-15 · Payments and billing

Stage 3 · Build | Frontend preview | Implementation 4e24d49

## Desk workflow

Open /payments at Cedar House as Owner. Select Mohan Shah in room 101. Record ₹500.25 cash against ₹1,200 due. Pay the remaining ₹699.75 by UPI using DEMO-451. Reopen the cash receipt. Its closing balance should still read ₹699.75 while the guest bill shows zero. Check out and find both receipts under Receipts.

The cash drawer moves from ₹11,000 to ₹11,500.25. UPI contributes only to the digital total. The sample ledger treats room 201's initial payment as current shift cash and other opening payments as historical UPI. Reloading resets preview transactions.

## Design and scope

The guest bill uses the booked total. The shared action dialog shows the remaining balance before confirmation. [Billing rules](../src/preview/utils/billing.ts) use integer paise, reject overpayment and duplicate UPI references within a hotel, and return the existing receipt for an identical request key and payload. No payment gateway, database, tax invoice or server-side concurrency guarantee is involved.

## Codex evidence

Codex inspected the Angular workspace, separated payment rules from UI state, reused page filters and form controls, and ran Chrome journeys. An initial failure exposed an inline component intercepting taps. Giving the bill component block layout restored normal clicks without forcing the test.

- [Browser journeys](../preview-tests/billing.spec.ts) passed as part of 23 checks with `npx playwright test -c preview.config.ts --workers=2 --timeout=30000`. The split-payment tests recorded zero /api/ requests at 360 and 1366 pixels.
- [Unit checks](../src/preview/utils/billing.spec.ts) cover parsing, replay, arithmetic, references, permissions and seeded balances.
- Set CAPTURE_PREVIEW=1 to capture bill and receipt screenshots in the sibling .tools folder. Physical devices and printer output remain unverified.
- Local verification on 20 December 2026 passed all 12 tests with `ng test --watch=false`. The `ng build --configuration preview` build succeeded. The live preview returned HTTP 200 at /payments.
