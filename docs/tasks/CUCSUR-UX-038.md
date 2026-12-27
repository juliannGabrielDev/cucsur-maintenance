# CUCSUR-UX-038 · Manager controls: accessible modals, reopen validation and priority guards

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`) for Slice 1; mobile engineering (`cucsur-mobile`) for Slice 2; independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review`: Web Slice 1 verified locally on `fix/cucsur-ux-038-web-manager-controls`; Mobile Slice 2 next).
- Priority and reason — P2 (`UX-026`, `UX-027`). Manager assignment/reopen/decision modals on `WEB-022` have keyboard/ARIA barriers, premature 1-char errors, unreachable empty-reopen validation, shared `errorMessage` leaks on `Escape`, and missing load-error/toast feedback; inline priority selects on `WEB-015` duplicate `id="priority"`, lack `aria-label`, call `alert()` on HTTP 500, leave stats stale, and `#priority` stays enabled on terminal reports (`WEB-022`).

## Related audit findings

- [UX-026](../audits/CUCSUR-UX-015.md#session-08-evidence) (P2): Assignment/reopen/decision modal keyboard & ARIA barriers, premature 1-char errors, disabled empty reopen submit, missing `maxlength`/counter/load-error/toast, shared Approve→Reject `errorMessage` leak (`WEB-022`), and mobile `AssignTechnicianSheet` error-clear/`maxLength`/counter gaps (`MOB-017`).
- [UX-027](../audits/CUCSUR-UX-015.md#session-08-evidence) (P2): Duplicate `id="priority"` without `aria-label`, `alert()` on HTTP 500, stale stats after priority edit (`WEB-015`), missing inline priority parity decision (`WEB-017`), and `#priority` enabled on terminal reports (`WEB-022`).

## Current behavior

At `4c3551b`:
- On `WEB-022` (`manager/reports/[id].vue` & `ReportDetail.vue`), technician cards in the assignment modal are non-focusable `<div>`s, specialty pills lack `aria-pressed`, failed `/users/technician/list` mimics an empty list with no retry, typing 1 char in the optional assign comment triggers an immediate error, `Reabrir` disables empty submit hiding the required message and uses `"comentario"` copy without `/500` counter, completed transitions show no toast, and Approve→Reject shares one `errorMessage` ref across `Escape`.
- On `WEB-015` (`/manager/reports/faults`), inline priority `<select>`s duplicate `id="priority"`, lack `aria-label`, fire native `window.alert()` on HTTP 500, and skip refreshing `/reports/faults/stats` on HTTP 200. On `WEB-022`, `#priority` stays enabled on terminal statuses (`CLOSED`, `CANCELLED`, `REJECTED`).
- On `MOB-017` (`assign-technician-sheet.tsx`), typing does not clear validation errors and the comment field omits `maxLength`/character counter.

## Expected behavior

- Assignment/reopen/decision modals on `WEB-022` isolate and reset error/form state on all dismiss paths, make technician cards keyboard-operable (`<button>` / `aria-pressed`), surface load-error + retry when `/users/technician/list` fails, validate comments on blur/submit with clear-on-edit, enable empty `Reabrir` submit to show `"El motivo de la reapertura es obligatorio."`, add `maxlength="500"` + live counter, and show confirmation toasts on completed transitions.
- Inline priority selects on `WEB-015` use unique IDs (`priority-${report.id}`) and `aria-label="Prioridad de ${report.subject}"`, replace `alert()` with non-blocking toast/error feedback, and refresh stats on success. `WEB-022` disables/hides `#priority` edits on terminal states (`CLOSED`, `CANCELLED`, `REJECTED`).
- Mobile `assign-technician-sheet.tsx` clears errors on typing and displays `maxLength` + character counter.

## Scope

- **Slice 1 (Web):** `apps/web/app/pages/manager/reports/[id].vue`, `apps/web/app/components/reports/ReportDetail.vue`, `apps/web/app/pages/manager/reports/faults/index.vue`, and Playwright E2E regression tests.
- **Slice 2 (Mobile):** `apps/mobile/src/components/reports/assign-technician-sheet.tsx`, `tsc --noEmit`, and unit tests.

## Out of scope

- Full app-wide dialog/focus-trap/reduced-motion audit (`CUCSUR-DS-042`).
- Manager export modal date filter preservation and access codes (`CUCSUR-WEB-040`).
- Adding inline priority selects to `/manager/reports/services` (`WEB-017` deferred until product requests inline editing parity on services; priority remains editable on `WEB-022`).

## Dependencies

- [CUCSUR-UX-023](CUCSUR-UX-023.md) (web/API PR #33 `73bf850`, mobile PR #34 `fe9e272`).

## Affected files

- `apps/web/app/assets/css/main.css`
- `apps/web/app/pages/manager/reports/[id].vue`
- `apps/web/app/components/reports/ReportDetail.vue`
- `apps/web/app/pages/manager/reports/faults/index.vue`
- `apps/web/tests/e2e/report-role-actions.spec.ts`
- `apps/mobile/src/components/reports/assign-technician-sheet.tsx`
- `docs/tasks/CUCSUR-UX-038.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-038-web-manager-controls` | Accessible manager modals, isolated error reset, load-error retry, reopen validation/counter, transition toasts, unique/labeled inline priority selects without `alert()`, stats refresh, terminal priority guard, Playwright E2E | None |
| Mobile | `fix/cucsur-ux-038-mobile-manager-controls` | Clear-on-type error and `maxLength`/counter in `assign-technician-sheet.tsx`, `tsc --noEmit` + unit tests | Web slice merged |

## Acceptance criteria

- [ ] Given Manager opens `Asignar`/`Reasignar` and `/users/technician/list` fails, then an error state with retry is shown instead of an empty list.
- [ ] Given Manager selects a technician by keyboard and submits an empty `Reabrir` form, then technician cards are focusable and `"El motivo de la reapertura es obligatorio."` appears.
- [ ] Given Approve fails with HTTP 500 and is dismissed via `Escape`, when Reject is opened, then no Approve error leaks into Reject.
- [ ] Given Manager changes inline priority on `WEB-015`, then selects have unique IDs and `aria-label`, HTTP 500 shows a non-blocking toast (no `alert()`), and HTTP 200 refreshes stats.
- [ ] Given a report is `CLOSED`, `CANCELLED`, or `REJECTED`, then `#priority` cannot be edited on `WEB-022`.
- [ ] Given mobile Manager types in `AssignTechnicianSheet` after a validation error, then the error clears and a character counter is shown.

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`.
- Mobile: `pnpm --filter reportes-mobile exec tsc --noEmit` and `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `3e279fb` (`fix/cucsur-ux-038-web-manager-controls`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1` | Build exit 0 (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1). Playwright `report-role-actions.spec.ts` **28/28 passed (32.9s)** covering isolated Manager Approve/Reject modal errors on `Escape`, blur/submit validation, technicians load-error + retry, `aria-pressed` specialty pills, non-premature assign comment validation, reachable empty `Reabrir` validation + `"motivo"` copy + `/500` counter + toasts, terminal priority lock on `WEB-022`, and unique labeled inline priority selects without `alert()` + stats refresh on `WEB-015`. Live API check and Mobile Slice 2 pending. | Pending PR |
| Mobile | Pending | `tsc --noEmit` + `node --test` | Pending | Pending |

## Follow-up tasks

- Next eligible tasks after `CUCSUR-UX-038` include `CUCSUR-UX-039` (Technician work), `CUCSUR-UX-035` (List controls), and `CUCSUR-WEB-040` (Exports and codes).
