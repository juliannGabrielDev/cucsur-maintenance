# CUCSUR-UX-036 · Report comprehension: owner/next-action guidance, Spanish metadata, attention badges and evidence a11y

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`) for Slice 1; mobile engineering (`cucsur-mobile`) for Slice 2; independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` — Web + API Slice 1 merged in PR #66 `4164f42`; Mobile Slice 2 verified locally on `fix/cucsur-ux-036-mobile-report-comprehension`, awaiting PR/merge).
- Priority and reason — P2 (`UX-020`, `UX-021`, `UX-039`). Report detail views (`WEB-019`–`WEB-022`, `MOB-014`–`MOB-017`) still omit an explicit current-owner / next-action banner and a recovery CTA on final `REJECTED` reports, hide `requiresManagerAttention` on work logs, show fault-only empty image/impact blocks on `SERVICE_REQUEST`, omit `slaDeadline` on mobile, and lack retry on transient 500 errors and keyboard/dialog accessibility on web evidence previews.

## Related audit findings

- [UX-020](../audits/CUCSUR-UX-015.md#session-06-evidence) (P2): Localized Spanish metadata, `requiresManagerAttention` work-log badge on both clients, hiding fault-only evidence/impact blocks on `SERVICE_REQUEST`, and surfacing `slaDeadline` on mobile. *(Manager `#priority` label, terminal guard, and toast replacement were already completed in `CUCSUR-UX-038`.)*
- [UX-021](../audits/CUCSUR-UX-015.md#session-06-evidence) (P2): Transient detail error state needs explicit `Reintentar` (distinct from `403`/`404`) on both clients; web evidence thumbnails must be keyboard-activatable `<button>` elements and the lightbox must expose `role="dialog"`, `aria-modal="true"`, and focus return. *(HTTP `403` reassignment recovery was already completed in `CUCSUR-API-030`.)*
- [UX-039](../audits/CUCSUR-UX-015.md#session-13-evidence) (P2): Explicit current-owner / next-action guidance banner near the top of report detail on both clients, plus a recovery CTA (`"Reportar nueva falla"`) when a member views a final `REJECTED` report. *(Top rejection and reopen reason callouts were already completed in `CUCSUR-UX-037` and `CUCSUR-UX-039`.)*

## Current behavior

At `origin/main` (after PR #65):
- Neither `ReportDetail.vue` nor `report-details.tsx` renders an explicit owner / next-action guidance banner near the top of the detail view, and `REJECTED` member reports show no recovery CTA explaining that rejection is final.
- `Bitácora` / work logs never render a badge when `requiresManagerAttention: true`. *(API previously did not persist this column on `WorkLog`; added `requiresManagerAttention Boolean @default(false)` + migration `20261228041200_add_work_log_requires_attention` and wired `addWorkLog` + `findOne` in Slice 1.)*
- `SERVICE_REQUEST` detail views still render `"No se adjuntaron imágenes."` on both clients; mobile `report-details.tsx` also renders `Impacto` unconditionally on services and omits `slaDeadline`.
- On web `ReportDetail.vue`, non-500/500 transient errors show `"¡Chispas! Algo salió mal."` with `Volver` only (no `Reintentar`), evidence thumbnails are non-focusable `<div>`s, and the lightbox overlay lacks `role="dialog"` / `aria-modal="true"` / focus return.

## Expected behavior

- Both clients display a compact top **Propietario / Siguiente acción** guidance banner tailored to `status`, `type`, and viewer role (e.g., *"Esperando revisión del Jefe de Departamento"*, *"En cola de asignación de Servicios Generales"*, *"Pendiente de verificación por Servicios Generales"*).
- `REJECTED` member reports clarify that rejection is final and offer a `"Reportar nueva falla"` (or `"Solicitar nuevo servicio"`) recovery link.
- Work logs with `requiresManagerAttention: true` display a visible Spanish attention badge on both clients.
- `SERVICE_REQUEST` details hide the `"No se adjuntaron imágenes."` placeholder on both clients; mobile hides `Impacto` on services and displays `slaDeadline` when present.
- Transient detail load errors (500/network) offer an explicit `Reintentar` button on both clients (keeping `403` reassignment recovery and `404` distinct).
- Web evidence thumbnails are keyboard-activatable `<button>` elements, and the lightbox uses `role="dialog"`, `aria-modal="true"`, `aria-label`, `Escape` dismissal, and focus return to the opener.

## Scope

- **Slice 1 (Web):** `apps/web/app/utils/report-guidance.ts`, `apps/web/app/components/reports/ReportDetail.vue`, `apps/web/app/types/reports.types.ts`, and Playwright E2E regression tests (plus optional 1-line API `select` addition in `findOne` if `workLogs.requiresManagerAttention` is missing).
- **Slice 2 (Mobile):** `apps/mobile/src/utils/report-guidance.ts`, `apps/mobile/src/components/reports/report-details.tsx`, `apps/mobile/src/types/reports.types.ts`, `tsc --noEmit`, and unit tests.

## Out of scope

- Full app-wide dialog/landmark/reduced-motion sweep (`CUCSUR-DS-042`).
- Global contrast token updates (`CUCSUR-DS-029`).
- List-view API changes (`GET /reports/list` `isReopened` / `CreateWorkLogDto` trim).

## Dependencies

- [CUCSUR-UX-022](CUCSUR-UX-022.md) (PR #31 `da6414e`, PR #32 `ae61f1e`).
- [CUCSUR-UX-028](CUCSUR-UX-028.md) (PR #39 `e0b3b3d`, PR #41 `cc3be80`).

## Affected files

- `apps/api/src/modules/reports/reports.service.ts` *(only if `workLogs.select` omits `requiresManagerAttention`)*
- `apps/web/app/utils/report-guidance.ts`
- `apps/web/app/types/reports.types.ts`
- `apps/web/app/components/reports/ReportDetail.vue`
- `apps/web/tests/e2e/report-role-actions.spec.ts`
- `apps/mobile/src/utils/report-guidance.ts`
- `apps/mobile/src/types/reports.types.ts`
- `apps/mobile/src/components/reports/report-details.tsx`
- `apps/mobile/tests/report-guidance.test.mjs`
- `docs/tasks/CUCSUR-UX-036.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-036-web-report-comprehension` | Owner/next-action banner, `REJECTED` member recovery CTA, `requiresManagerAttention` badge, hide empty evidence on services, retry on transient error, keyboard evidence `<button>` + dialog lightbox, Playwright E2E | None |
| Mobile | `fix/cucsur-ux-036-mobile-report-comprehension` | Owner/next-action banner, `REJECTED` recovery CTA, `requiresManagerAttention` badge, hide empty evidence & `Impacto` on services, show `slaDeadline`, `tsc --noEmit` + unit tests | Web slice merged |

## Acceptance criteria

- [ ] Given a user opens any report detail (`WEB-019`–`WEB-022`, `MOB-014`–`MOB-017`), then a top banner names the current owner and next action in Spanish.
- [ ] Given a member views a `REJECTED` report, then the detail explains it is final and offers a recovery CTA to submit a new fault/service.
- [ ] Given a work log has `requiresManagerAttention: true`, then both web and mobile show a visible attention badge in `Bitácora`.
- [ ] Given a report is a `SERVICE_REQUEST`, then neither client shows `"No se adjuntaron imágenes."`, and mobile hides `Impacto` while showing `slaDeadline` when present.
- [ ] Given loading a report detail returns HTTP 500, then web shows an explicit `Reintentar` button distinct from `403` reassignment recovery.
- [ ] Given a user activates an evidence thumbnail on web by keyboard, then the lightbox opens as `role="dialog"` `aria-modal="true"`, closes on `Escape`, and returns focus to the thumbnail button.

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`.
- Mobile: `pnpm --filter reportes-mobile exec tsc --noEmit` and `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web + API | `fix/cucsur-ux-036-web-report-comprehension` | API: `prisma generate`, `prisma migrate deploy` (local `20/20` applied), `jest` (**15/15 suites, 143/143 passed**), `nest build` (exit 0). Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` (exit 0); Playwright `report-role-actions.spec.ts` (**34/34 passed, 45.4s**) and `-g "CUCSUR-UX-036"` rerun after Soft Neo-Brutalist banner tweak (**2/2 passed, 3.9s**). Deployed PostgreSQL migration and live API check open. | PR #66 / `4164f42` |
| Mobile | `fix/cucsur-ux-036-mobile-report-comprehension` | `pnpm --filter reportes-mobile exec tsc --noEmit` (**0 diagnostics**); `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` (**47/47 passed**, incl. 3 new `report-guidance.test.mjs`). Added `report-guidance.ts`, Soft Neo-Brutalist owner/next-action card, `REJECTED` recovery CTA, `Atención prioritaria` work-log badge, empty-evidence & `Impacto` hiding on `SERVICE_REQUEST`, and `slaDeadline` row. Android/iOS QA pending. | Pending PR |

## Follow-up tasks

- Remaining unblocked tasks after `CUCSUR-UX-036` include `CUCSUR-WEB-040` and `CUCSUR-DS-042`.
