# SP-22 · Frontend integration readiness

20 December 2026 · Build, review, test and document

## Review

The local frontend develop base was `c8947ef`. The preview tip `f37a7a1` contained the design and QA work (SP-11 through SP-21, SP-25 and SP-26). SP-04's desk `17b4d62` was on a separate line. Merge `ec14c04` preserves both parents. The Angular root now hosts the reservation desk and one shared toast host. The old directory request is retired. A late failed property selection cannot replace the newer selection.

Review covered changed paths, common credential patterns, generated artifacts, whitespace, role-sensitive views and production bundle markers. No matches for the checked credential formats or Room 204 preview markers in the corresponding scans. Pattern checks cannot guarantee absence of sensitive data. Keep local logs, credentials and screenshots outside Git.

## Integration contract for SP-23 and SP-24

| Responsibility | Boundary |
| --- | --- |
| Synthetic preview | `src/preview/main.ts` uses local fixtures and rejects HTTP. Reset and role simulation stay here. |
| API mode | `src/main.ts` uses the session and feedback interceptor. A URL query must never enable synthetic privileges in this build. |
| Session | Extract the current app's session and property requests into a service in SP-23. Use server memberships, CSRF for writes and invalidate prior property requests on switches or logout. |
| Desk | Reuse `src/reservations/desk-api.ts` in SP-24. Preserve version checks, integer paise, hotel dates and server validation. |
| Shared UI | Move reusable presentation into shared components incrementally. Supply typed data through feature services. Keep fixture imports out of production. |
| Failures | Interceptor owns HTTP notifications. The desk retains stale state and recovery controls. Never fall back to synthetic data on a service failure. |

## Repeatable evidence

Codex inspected Git ancestry and merge conflicts and used Angular HTTP mocks to reproduce duplicate reporting. The focused test first saw two copies of the same 503 detail. The corrected run saw one. Angular unit tests passed 55/55 across eight files. The default production build passed.

Run `npm test -- --watch=false` and `npm run build` from the frontend using Node 24. With the local demo database configured, package the backend after building Angular, then run `npx playwright test` from frontend. The API suite uses the dedicated staypilot_e2e schema.

| Check | Result |
| --- | --- |
| [H01](../e2e/reservations.spec.ts) and [H02](../e2e/access.spec.ts) | 8/8 passed against Spring Boot `a3b5971` and Docker PostgreSQL, including phone layouts, overlapping stays, cancellation, property scope and stale updates |
| [Room 204](../preview-tests/demo.spec.ts) | 2/2 passed at 360 and 1366 px using `npx playwright test demo.spec.ts -c preview.config.ts` |
| [Preview baseline](SP-21-competition-demo.md) | Preview source, shared controls, feedback, dependencies and preview tests unchanged from SP-21. Reused its broader results. |

Docker Desktop was initially offline. Starting it allowed the demo database checks to pass. The local Maven package used `-o package -DskipTests`. Run a clean verify for release to avoid stale generated assets. No full backend suite, physical-device run or remote branch validation in SP-22. H03–H08 still require API integration. Exact model effort, token and credit usage were unavailable.
