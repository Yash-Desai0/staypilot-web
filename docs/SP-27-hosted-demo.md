# SP-27 · Public Room 204 demo

22 December 2026 · Build, test, document and ship

[Open StayPilot](https://yash-desai0.github.io/staypilot-web/) and follow the blue guide. A ₹1,200 digital payment settles a guest bill after the shift closes. The cash drawer remains ₹50 short. Continue through checkout, cleaning, the next arrival and the activity log. Switch hotels to compare room 204. The [walkthrough](SP-21-competition-demo.md) lists the amounts and roles.

## Scope

Use only fictional information. The Angular preview uses local fixtures and role switching. Changes to bookings, payments and room state live in memory. Refreshing recreates the records. Appearance preferences can persist in the browser. The standard preview also retains filters in the tab. The public build blocks API connections and form submissions. The [integrated RC2 release](https://github.com/Yash-Desai0/StayPilot/releases/tag/v0.1.0-rc.2) covers real session checks, PostgreSQL, shared state and audit persistence.

## Verify and publish

1. Use Node 24 and run `npm ci`, then `npm run build:demo`. Only the contents of `dist/site/staypilot-web` and the generated third-party notices belong on Pages.
2. Serve `dist/site` on loopback and set `STAYPILOT_DEMO_URL` to the absolute URL ending in `/staypilot-web/`. Run `npx playwright test -c preview.config.ts --timeout=60000`. The tests use Chrome on Windows and Chromium on Linux.
3. Run [StayPilot guided demo](../.github/workflows/pages.yml) manually from main. It tests the static output before publishing it to GitHub Pages. The deployment job has no checkout step. Repeat step 2 with the public HTTPS address to check the live site.

## Codex evidence

The first static rehearsal passed both guided workflows. A new popup test caught the standard preview losing its mode on refresh because navigation replaced the query string. Keeping the mode in the Angular hash fixed the failure. All three tests passed on the rebuilt site. The two journeys also check for API traffic, page errors, missing assets and horizontal overflow. The phone check uses a touch-enabled Chromium viewport. No physical device was used.

The [first deployment](https://github.com/Yash-Desai0/staypilot-web/actions/runs/50960008000) also passed these three checks on the public URL. A wider replay of the standard preview cases with hash routes passed 46 of 47. Pressing Back as Housekeeping redirected correctly but dropped the selected scenario. A new fourth [static test](../preview-tests/demo.spec.ts) reproduced the loss. The role guard now carries the same scenario query as the navigation service.
