# SP-26 · Compact text and notification bursts

Stage 3 · Build and test · 20 December 2026 · Angular frontend

## Shared behaviour

Use [spClamp](../src/shared/clamp.ts) on a text-only element. The default line-clamp-1 fits guest names and filter values. Set [lines]="2" for activity messages, handover notes and toast text. Keep currency, form errors and full receipt details visible. PrimeNG showOnEllipsis measures both dimensions. Keyboard focus is enabled on clipped standalone labels, and nested labels keep their parent button as the focus target.

[TooltipOwner](../src/shared/tooltip-owner.ts) closes the previous hint when the pointer, touch or focus moves to another target. The shared arrow uses the direction PrimeNG picks at runtime. For example, hover the Filters button in Rooms to see the upward-pointing arrow.

[ToastService](../src/feedback/toast.service.ts) displays one message at a time. The close button immediately advances to the next message. Pending items have a count and Dismiss all clears the current queue without invalidating subsequent HTTP responses. Switching hotel or role also invalidates stale responses. An identical active or queued message with the same severity is ignored.

## Evidence

Codex inspected the installed PrimeNG directive, ran local Chrome journeys, compared screenshots and measured the rendered arrow and text rectangles. A restored New reservation tooltip conflicted with the guest tooltip. The shared owner removed that overlap. The original arrow had colour but its triangle was covered by the text box. Removing the opposite border and centring the triangle exposed it. Regression assertions now check geometry.

- [Browser checks](../preview-tests/overflow.spec.ts) exercise short names, long names, keyboard focus, held touch, arrow placement and a burst of acknowledgements followed by room confirmations.
- [Timer checks](../src/feedback/feedback.spec.ts) enqueue 50 distinct errors after a success, retry a duplicate, advance timers, manually dismiss and clear the remaining queue.
- CAPTURE_PREVIEW=1 saves local captures outside Git. Chrome emulates mobile viewports and touch. Physical devices and other browser engines were not exercised.

Implementation 58d0e9b. The final run of `npx playwright test -c preview.config.ts --workers=2 --timeout=30000` passed 43 journeys in 46.5 seconds. `ng test --watch=false` passed 27 tests. Both `ng build` and `ng build --configuration preview` succeeded.
