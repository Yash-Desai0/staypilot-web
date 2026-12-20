# SP-18 · Shared workspace controls

Stage 3 UI enhancement on top of SP-14. Local implementation 8657707. The goal was to expose page context and filters consistently and make consequential room updates reviewable. This change is limited to the synthetic preview.

## Design decisions

The shared header uses a module breadcrumb, page title, icon, accessible information button and page actions. The information button opens a help dialog for touch and keyboard users. Icon buttons use [PrimeNG Tooltip](https://primeng.org/tooltip).

The right-hand native dialog uses the [Carbon batch filtering pattern](https://carbondesignsystem.com/patterns/filtering/). Draft edits stay isolated until Apply filters. Reset empties the draft. Cancel or Escape discards edits. The count and removable chips show what is applied. Clear filters clears only the current scope. Page metadata defines the fields and help. RxJS BehaviorSubject bridges to an Angular signal. Only applied criteria are written to sessionStorage, keyed by hotel, role and page, including a distinct calendar view. Reset demo clears all scopes. No guest records are persisted. Use fictional search terms.

[PrimeNG ConfirmDialog](https://primeng.org/confirmdialog) reviews room updates, optional ready actions and demo resets. Validation precedes review and runs again before saving. Rejecting an edit returns to the draft. Existing reasoned cancellation is retained. No room deletion was added. Fixed dialog headers and footers surround independently scrollable content.

## Evidence

Codex inspected existing controls, checked design references, used Angular and RxJS, reviewed desktop and phone captures and ran local Chrome checks. Early selectors matched hidden dialogs and duplicated help text. The revised checks target visible roles, headings and the modal surface.

- npx playwright test -c preview.config.ts --workers=2 passed 20 journeys in 34.0 seconds, including persisted filters, property switching, help, tooltip, rejection, acceptance, reset and simulated 360, 768 and 1366 pixel layouts.
- ng test --watch=false passed six tests. ng build --configuration preview passed.
- [Control journeys](../preview-tests/controls.spec.ts) and [calendar journeys](../preview-tests/calendar.spec.ts) reproduce the key checks. CAPTURE_PREVIEW=1 saves screenshots outside the tracked frontend.

The local browser results do not cover physical devices, hosted CI, API access or backend authorization.
