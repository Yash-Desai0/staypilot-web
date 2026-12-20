# SP-25 · Application notifications

Stage 3 · Build and test · 20 December 2026

## Message ownership

Both Angular entry points mount one [toast host](../src/feedback/toast-host.ts). The [HTTP interceptor](../src/feedback/feedback.interceptor.ts) handles relative /api/ requests. Components should avoid repeating the same message. The interceptor passes responses and errors through unchanged. Feature code remains responsible for field errors, retry controls and handling unsuccessful operations.

The generic frontend type ApiResponse<T> describes an optional integration format. Example response for a successful write

```json
{"success":true,"message":"Payment recorded","data":{"receiptId":"SP-1-0007"}}
```

An example conflict uses HTTP 409

```json
{"success":false,"code":"ROOM_UNAVAILABLE","message":"The room is already booked."}
```

Use short, operator-safe messages. Do not include credentials, stack traces or sensitive guest details. Spring ProblemDetail detail is supported when message is missing. Standard HTTP errors without display text use a frontend fallback. HTTP 200 with success false shows an error, while the original body still reaches the subscriber. Prefer appropriate non-2xx statuses for failures.

Reads are quiet on success. Empty writes and 204 responses have no success text. The initial anonymous session probe is quiet on 401. Set SILENT_REQUEST in HttpContext to suppress both kinds of feedback for a background operation.

## Local preview

The preview blocks HTTP. Local actions publish through the same [queue](../src/feedback/toast.service.ts). The host floats at the bottom right on desktop and above the bottom safe area on phones. Active and waiting messages with identical severity and normalized text are coalesced. Distinct messages display in order. Success lasts 4.5 seconds and errors last 8 seconds. Dismiss advances the queue. Switching hotel or role clears pending preview feedback.

## Evidence

Codex traced the inline notices, checked Spring reservation error fields, implemented shared Angular feedback and exercised both bootstrap paths with builds. [Mocked HTTP tests](../src/feedback/feedback.spec.ts) cover message selection, duplicates, queued delivery, session scope, plain text and timers. [Browser checks](../preview-tests/toast.spec.ts) compare heading positions before and after confirmation at 360 and 1366 pixels. The first plain-text check included template whitespace. The corrected assertion trims outer whitespace and also checks that no markup was created.

No backend response formats were changed. HTTP behavior was tested with Angular's test controller. Live integration and physical devices remain unverified.

## Results

Implementation 53a94bf. A room edit check found the full maintenance note in both the timeline and the temporary overlay. The preview now keeps the full reason in history and uses a concise confirmation.

- `ng test --watch=false` passed 26 tests including mocked session feedback.
- `npx playwright test -c preview.config.ts --workers=2 --timeout=30000` passed 38 journeys in 43.4 seconds.
- `ng build` and `ng build --configuration preview` succeeded. CAPTURE_PREVIEW=1 saves the toast screenshots outside the repository.
