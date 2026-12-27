# CUCSUR-WEB-017 · Manager dashboard and stats filters

## Status and ownership

- Owner and reviewer — Backend API (`cucsur-api`) for slice 1; web engineering (`cucsur-web`) for slice 2.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` — both slices merged: API PR #48 `48d40aa`, Web PR #49 `334d1f2`; live API integration check pending).
- Priority and reason — P1 (`UX-003`). `/manager` currently shows 4 hardcoded `"0"` KPIs, unwired/unlabeled filter controls, and zero API calls.

## Related audit findings

- [UX-003](../audits/CUCSUR-UX-015.md#session-04-evidence) (P1): confirmed in Session 04.
- Product specification: [CUCSUR-PROD-016](CUCSUR-PROD-016.md).

## Scope

- **Slice 1 (API):** Extend `GET /reports/faults/stats` and `GET /reports/services/stats` in `apps/api/src/modules/reports/` to accept optional `sede` and `period` (`7d`, `1m`, `6m`, `1y`), matching `buildReportWhere` / `resolvePeriod` in `ReportsService`. Include unit/controller verification (and E2E check if warranted).
- **Slice 2 (Web):** Replace static `/manager/index.vue` with the approved dashboard:
  - `Todos / Fallas / Servicios` selector (default `Todos`).
  - Labeled `Sede` and `Periodo` controls (accessible `<label>` / `aria-label`, default all).
  - 4 clickable KPI cards (`Por asignar` / `APPROVED`, `En atención` / `ASSIGNED+IN_PROGRESS`, `Por verificar` / `RESOLVED`, `Pendientes de jefe` / `PENDING_APPROVAL`) linking directly to filtered queues preserving `sede` and `period`.
  - Secondary metrics: `Escalados por SLA` and `Tiempo promedio de resolución`.
  - Compact `"Requiere tu atención"` list (up to 5 `APPROVED` unassigned or `RESOLVED` reports).
  - Quick actions to `Fallas`, `Servicios`, and `Nuevo reporte`.
  - `ErrorState` with retry for failed stats/list requests (never false `"0"` KPIs).
  - Playwright E2E coverage in `apps/web/tests/e2e/`.

## Out of scope

- Mobile Manager home (`CUCSUR-MOB-018`).
- `/manager/stats/*` analytics subroutes.

## Dependencies

- [CUCSUR-PROD-016](CUCSUR-PROD-016.md) (`Done`).
- Branch from `main` (`38f68aa+`).

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| API | `feat/cucsur-web-017-stats-filters` | Accept optional `sede` and `period` on `GET /reports/{faults,services}/stats` with unit tests | None |
| Web | `feat/cucsur-web-017-manager-dashboard` | Replace static `/manager` with approved KPIs, filters, `"Requiere tu atención"`, quick actions, `ErrorState`, and Playwright E2E | API slice merged |

## Acceptance criteria

- [x] Given `sede` and/or `period` are passed to `GET /reports/faults/stats` or `/services/stats`, then counts match the filtered `GET /reports/list` results.
- [x] Given Manager opens `/manager`, then `Todos / Fallas / Servicios` defaults to `Todos` and all 4 KPIs reflect real API counts.
- [x] Given Manager changes `Sede` or `Periodo`, then KPIs and `"Requiere tu atención"` refresh and KPI links preserve active filters.
- [x] Given stats or list requests fail with HTTP 500, then `ErrorState` with `Reintentar` is shown instead of `"0"` KPIs.

## Regression tests

- API: `pnpm --filter reportes-backend test` and `pnpm --filter reportes-backend build`.
- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| API | `7c9a4f0` (`feat/cucsur-web-017-stats-filters`) | `pnpm --filter reportes-backend test` & `pnpm --filter reportes-backend build` | 15/15 suites (142/142 passed, incl. `reports.stats.spec.ts`); `nest build` exit 0. Live PostgreSQL E2E not rerun. | PR #48 (`48d40aa`) |
| Web | `48d40aa` (`feat/cucsur-web-017-manager-dashboard`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` & `pnpm --filter reportes-web exec playwright test` | Nuxt build exit 0; Playwright **27/27 passed** covering combined `Todos` KPIs, scope switch, floating `Sede`/`Periodo` dock + `Limpiar`, 2-column mobile KPI grid, top-5 attention ranking, KPI queue filter preservation (`period` + `sede` + `status`), and HTTP 500 `ErrorState` + retry. Live API integration pending. | PR #49 (`334d1f2`) |
