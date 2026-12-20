# StayPilot contributor instructions

Work in this frontend repository. Read the coordination repository plan under docs/02-plan. Branch from develop using feature/SP-NN-description, bugfix/SP-NN-description or enhancement/SP-NN-description. Target develop for review. Reserve main for releases.

- Start a change with a story ID, expected behavior and one repeatable check. Preserve H01–H08. For a bug, reproduce it and add a failing test before fixing it.
- Derive user identity from the session. Enforce role and hotel membership on every operation. Return only necessary fields. Use synthetic fixtures and keep secrets, raw transcripts and local exports outside version control.
- Use integer paise, hotel-local stay dates and server timestamps. Record changes and their audit events in one transaction. Never edit a closed handover.
- Keep applied migrations immutable. Test concurrent writes against PostgreSQL. Never reset a shared database. Limit seed/reset commands to isolated demo or test profiles.
- Planned checks after scaffolding are Maven wrapper verify in backend, npm ci and npm test -- --watch=false in frontend, then Playwright for affected journeys. Document the exact working commands when added.
- Review the diff for unexpected files, access scope and mobile privacy. Report checks run, failures and omissions. Update acceptance links and the evidence log. Never infer model settings, token usage or test outcomes.
- Keep commits small and meaningful. Do not publish a release, push externally or change repository visibility without authorization.
