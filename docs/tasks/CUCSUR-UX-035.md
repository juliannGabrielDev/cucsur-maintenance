# CUCSUR-UX-035 · List controls: narrow-viewport filters, pagination ARIA, card semantics and archive copy

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`) for Slice 1; mobile engineering (`cucsur-mobile`) for Slice 2; independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` — Web Slice 1 merged in PR #64 `2bdd0b2`; Mobile Slice 2 verified locally on `fix/cucsur-ux-035-mobile-list-controls` awaiting PR/merge; unblocked by `CUCSUR-WEB-025` merged in PR #37 `bad99eb`).
- Priority and reason — P2 (`UX-019`). Narrow web viewports hide all column filters inside `hidden sm:block` tables; `Pagination.vue` lacks accessible names and `aria-current="page"`; `ReportCard.vue` nests `<button>` inside `<article role="button">`; `WEB-015`/`WEB-017` silently show `0` KPIs on stats HTTP 500; `WEB-018` subtitle says `"fallas"` and history empty states say `"resueltas"` instead of `"cerradas"`; mobile `MOB-012`/`MOB-013` mix active and archived reports.

## Related audit findings

- [UX-019](../audits/CUCSUR-UX-015.md#session-06-evidence) (P2): Narrow web hides all column filters (`WEB-006`–`008`, `WEB-014`–`018`), `Pagination.vue` lacks `aria-label`/`aria-current="page"`, `ReportCard.vue` nests interactive controls, `WEB-015` stats 500 falls back to `0` (extends `UX-009`), `WEB-018` `"fallas"` copy-paste and `WEB-016`/`WEB-018` `"resueltas"` empty copy, and mobile `MOB-012`–`013` mix active and archived reports.

## Current behavior

At `d8dba5e`:
- On `WEB-006`–`WEB-008` and `WEB-014`–`WEB-018`, all `TableColumnFilter` / `TableColumnDateFilter` controls sit inside `hidden sm:block` tables, leaving `0` filter buttons visible at `390×844`.
- `Pagination.vue` icon-only previous/next buttons lack `aria-label`, and the active page button lacks `aria-current="page"`.
- `ReportCard.vue` renders `<button>` inside `<article role="button" tabindex="0">`.
- `manager/reports/faults/index.vue` (`WEB-015`) and `manager/reports/services/index.vue` (`WEB-017`) ignore stats errors and render `0` KPIs on HTTP 500.
- `manager/reports/services/history.vue` (`WEB-018`) subtitle says `"fallas"` instead of `"solicitudes de servicio"`, and both manager history pages say `"resueltas"` instead of `"cerradas"` in empty states.
- On mobile `MOB-012` (`faults.tsx`) and `MOB-013` (`services.tsx`), active and archived (`CLOSED`/`CANCELLED`/`REJECTED`) reports are mixed without a dedicated archive toggle.

## Expected behavior

- `Pagination.vue` exposes `<nav aria-label="Paginación">`, `aria-label="Página anterior"`, `aria-label="Página siguiente"`, `aria-label="Página N"`, and `aria-current="page"` on the active page.
- `ReportCard.vue` removes nested interactive controls (`<article>` is non-interactive; title and footer action use clean `<NuxtLink>` targets with accessible names).
- Narrow web viewports (`< sm`) provide a `Filtros` trigger opening a `Modal.vue` dialog (`ReportFiltersModal.vue`) with labeled `<select>` / date controls matching each page's active filter state, active filter count badge, and `Limpiar` action.
- `WEB-015` and `WEB-017` render `<ErrorState>` with unified retry on stats HTTP 500 instead of false `0` KPIs.
- `WEB-018` subtitle reads `"Historial completo de solicitudes de servicio cerradas, rechazadas o canceladas."` and `WEB-016`/`WEB-018` empty descriptions say `"cerradas, canceladas o rechazadas"`.
- Mobile `MOB-012` and `MOB-013` keep active queues only (`PENDING_APPROVAL`, `APPROVED`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`) and link via a header `Historial` button to dedicated stack routes (`/reports/faults/history`, `/reports/services/history`) powered by a shared `ManagerReportHistoryScreen` (`CLOSED`, `CANCELLED`, `REJECTED`).

## Scope

- **Slice 1 (Web):** `Pagination.vue`, `ReportCard.vue`, new `ReportFiltersModal.vue`, narrow filter trigger wiring across `member/index.vue`, `head/index.vue`, `technician/index.vue`, `technician/history.vue`, `manager/reports/faults/index.vue`, `manager/reports/faults/history.vue`, `manager/reports/services/index.vue`, `manager/reports/services/history.vue`; stats error handling on `WEB-015`/`WEB-017`; copy fixes on `WEB-016`/`WEB-018`; Playwright E2E regression tests.
- **Slice 2 (Mobile):** `apps/mobile/src/utils/manager-queue.ts`, `apps/mobile/src/components/reports/manager-report-history.screen.tsx`, `apps/mobile/src/app/(manager)/reports/{faults,services}/history.tsx`, `(manager)/_layout.tsx`, and `(manager)/(tabs)/{faults,services}.tsx` (active-only queues + `Historial` button); `tsc --noEmit` and unit tests.

## Out of scope

- Directory pages `/head/users` (`WEB-024`) and `/manager/users` (`WEB-025`) narrow filters (can be wired in a follow-up using the same modal pattern).
- Full app-wide dialog/landmark/reduced-motion sweep (`CUCSUR-DS-042`).
- Export modal date preservation (`CUCSUR-WEB-040`).

## Dependencies

- [CUCSUR-WEB-025](CUCSUR-WEB-025.md) (PR #37 `bad99eb`).

## Affected files

- `apps/web/app/components/Pagination.vue`
- `apps/web/app/components/reports/ReportCard.vue`
- `apps/web/app/components/shared/ReportFiltersModal.vue`
- `apps/web/app/pages/member/index.vue`
- `apps/web/app/pages/head/index.vue`
- `apps/web/app/pages/technician/index.vue`
- `apps/web/app/pages/technician/history.vue`
- `apps/web/app/pages/manager/reports/faults/index.vue`
- `apps/web/app/pages/manager/reports/faults/history.vue`
- `apps/web/app/pages/manager/reports/services/index.vue`
- `apps/web/app/pages/manager/reports/services/history.vue`
- `apps/web/tests/e2e/report-role-actions.spec.ts`
- `apps/mobile/src/utils/manager-queue.ts`
- `apps/mobile/src/components/reports/manager-report-history.screen.tsx`
- `apps/mobile/src/app/(manager)/_layout.tsx`
- `apps/mobile/src/app/(manager)/reports/faults/history.tsx`
- `apps/mobile/src/app/(manager)/reports/services/history.tsx`
- `apps/mobile/src/app/(manager)/(tabs)/faults.tsx`
- `apps/mobile/src/app/(manager)/(tabs)/services.tsx`
- `apps/mobile/tests/manager-queue.test.mjs`
- `docs/tasks/CUCSUR-UX-035.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-035-web-list-controls` | Accessible `Pagination.vue`, non-nested `ReportCard.vue`, narrow-viewport `ReportFiltersModal.vue` across report lists, `WEB-015`/`WEB-017` stats `ErrorState`, `WEB-016`/`WEB-018` copy fixes, Playwright E2E | None |
| Mobile | `fix/cucsur-ux-035-mobile-list-controls` | Separate active vs archived (`CLOSED`/`CANCELLED`/`REJECTED`) queues on `MOB-012`/`MOB-013`, verify error states, `tsc --noEmit` + unit tests | Web slice merged |

## Acceptance criteria

- [x] Given a user views any paginated web list, then `Pagination.vue` exposes `aria-label` on prev/next/page buttons and `aria-current="page"` on the active page.
- [x] Given a user browses mobile cards on web (`390×844`), then `ReportCard.vue` has no nested interactive elements and opens report detail via keyboard and touch.
- [x] Given a user opens a web report list at `390×844`, then the `Filtros` button opens a modal allowing filtering by status/category/sede/impact/priority/date (as applicable to the page).
- [x] Given `WEB-015` or `WEB-017` stats return HTTP 500, then `<ErrorState>` is rendered instead of `0` KPIs and `Reintentar` recovers.
- [x] Given a user visits `WEB-016`/`WEB-018`, then `WEB-018` subtitle says `"solicitudes de servicio"` and empty states say `"cerradas, canceladas o rechazadas"`.
- [x] Given a manager views `MOB-012`/`MOB-013`, then active and archived reports are separated cleanly.

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`.
- Mobile: `pnpm --filter reportes-mobile exec tsc --noEmit` and `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `fix/cucsur-ux-035-web-list-controls` (from `d8dba5e`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` (exit 0); `playwright test tests/e2e/report-role-actions.spec.ts --workers=1` (31/32 passed, fixed desktop table selector in test #32); `playwright test tests/e2e/report-role-actions.spec.ts -g "CUCSUR-UX-035" --workers=1` (2/2 passed, 7.3s) | Updated `CUCSUR-WEB-025` selector to accessible `Página 2`. Live API check pending. | PR #64 / `2bdd0b2` |
| Mobile | `fix/cucsur-ux-035-mobile-list-controls` (from `2bdd0b2`) | `pnpm --filter reportes-mobile exec tsc --noEmit` (0 diagnostics); `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` (44/44 passed incl. 3 new `manager-queue.test.mjs`) | Android/iOS physical device/emulator runtime QA pending. | Pending PR |

## Follow-up tasks

- Remaining unblocked tasks after `CUCSUR-UX-035` include `CUCSUR-UX-036`, `CUCSUR-WEB-040`, and `CUCSUR-DS-042`.
