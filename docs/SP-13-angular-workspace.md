# SP-13 · Angular workspace and compact navigation

## Stage 3 evidence

The goal was to review more operational information on one screen, reuse form controls and keep navigation separate from domain actions. This frontend ticket builds on SP-12. Use npm run preview for synthetic data. The Spring application, PostgreSQL schema and API entry point were unchanged.

## Implementation map

| Area under src/preview | Responsibility |
| --- | --- |
| main.ts | Bootstrap the router, PrimeNG and preview HTTP provider |
| layout | Property picker, two-level sidebar, role menu and settings |
| core | Route guard, preview interceptor, hotel state, desk actions, navigation and preferences |
| features | Lazy pages, charts and desktop reservation grid |
| shared | Native button and input components, INR pipe, stay rows, action controls and confirmation dialog |
| models, data, utils | Domain types, sample hotels, currency and stay calculations |

Use button[spButton] with label and icon for an icon-only action. Use input[spInput] inside a visible label or supply an accessible name. Keep destructive changes behind confirmation. Cancellation records a reason and retains history. Reset discards the synthetic session. Only the sidebar, density and room confirmation preferences persist locally.

## Library evaluation

- [PrimeNG](https://primeng.org/chart) wraps Chart.js for the current room distribution and balances by room. Unstyled controls keep the existing palette. PrimeIcons supplies navigation and action symbols.
- [AG Grid Community](https://www.ag-grid.com/angular-data-grid/community-vs-enterprise/) supplies sorting and pagination. The desktop grid is deferred. Widths up to 850 pixels use stay cards with the same actions and filters.
- [Fuse.js](https://www.fusejs.io/) handles approximate guest names. Room numbers use prefix matching and the status and arrival filters are exact. No paid admin template was included.
- [Angular guards](https://angular.dev/guide/routing/route-guards) restrict the preview screens for housekeeping. The [HTTP interceptor](https://angular.dev/guide/http/interceptors) rejects Angular HttpClient requests in the preview. Neither is server authorization.

## Checks

Codex inspected the repository, reviewed library documentation, installed pinned dependencies, implemented the split and ran local Chrome and Angular checks. Initial browser runs exposed a blank root route and missing icon labels. Added the default overview redirect and accessible names. Tests now distinguish settings buttons from dialogs and wait for role navigation before browser Back.

- npx playwright test -c preview.config.ts passed 11 journeys. Coverage included 360, 768 and 1366 pixel layouts, account switching, guard redirects, confirmation, fuzzy search, clearing filters, payment totals, chart summaries, room status and retained settings.
- ng test --watch=false passed 3 existing unit tests on this branch.
- Both ng build --configuration preview and the regular Angular build passed. Captures are local only.
- These checks cover a synthetic preview in desktop Chrome, including simulated widths. Real API permissions, physical devices and hosted CI are outside this run.
