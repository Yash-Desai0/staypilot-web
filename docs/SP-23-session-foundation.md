# SP-23 · Authentication and API integration foundation

20 December 2026 · Build, test, review and document · Frontend `ff4acb9` with Spring Boot `a3b5971`

## H02 · Hotel assignments and session lifecycle

The API-backed Angular entry point restores membership from Spring's cookie session. Sign-in, workspace and recovery are separate views. Guarded hash routes survive refresh when served from the packaged JAR. The server enforces permissions. A query parameter cannot enable preview roles in the API build.

- [Session](../src/core/session.ts) reads the profile, selects only assigned hotels, waits for selection success and ignores superseded responses. A 401 on protected operations returns the user to sign-in. A failed profile load offers recovery. Unknown roles and absent assignments have no desk.
- [Request configuration](../src/core/api.ts) limits the timeout and CSRF policy to relative API v1 requests. Writes request a fresh Spring token before dispatch. No automatic replay of mutations. Existing shared feedback handles HTTP failures.
- [Routes](../src/access/routes.ts) separate desk staff from housekeeping. The cleaner view remains a placeholder for SP-07. The reservation calendar and room UI migration remains SP-24. Preview fixtures and entry point stayed unchanged.

## Verification evidence

Codex compared the Spring profile contract with the Angular client, extracted the session and API services, used Angular HTTP mocks, reviewed the diff and exercised Chrome against the packaged app with synthetic PostgreSQL data.

| Check | Result |
| --- | --- |
| [Session tests](../src/app.spec.ts) | Anonymous startup, single login error, stale selection, expiry, unavailable service, missing assignments and failed CSRF request covered |
| [Denied write](../src/reservations/desk.spec.ts) | Red test retained the guest name after HTTP 403. Clearing the editor on 401/403 fixed it. The draft, selected room and panel now clear together. |
| Angular tests and production build | 59 passed in eight files. Production bundle built successfully. |
| [Browser access](../e2e/access.spec.ts) and [reservations](../e2e/reservations.spec.ts) | 9 passed. Includes session loss, anonymous deep links, housekeeping at 360 px, owner switching, persisted choice, sign-out, cross-hotel denial, booking races and stale edits. |

## Repeat

Use Node 24 and locked frontend dependencies. Run `npm test -- --watch=false` and `npm run build`. With the local demo database running and its environment configured, run `mvnw.cmd -B -ntp -o clean package -DskipTests` in backend with cached Maven dependencies, then `npx playwright test --reporter=list` in frontend. Playwright starts the JAR on port 18083 with the dedicated staypilot_e2e schema.

Focused tests preceded the integrated runs. The final run followed the access-loss fix. No backend unit suite, physical-device run or full preview rerun in this ticket. Model, reasoning effort, token totals and credit usage were unavailable.
