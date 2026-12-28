# CUCSUR-WEB-040 · Exports, department import/delete, access codes and orphan route cleanup

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`); independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` on `fix/cucsur-web-040-exports-import-codes`, awaiting PR/merge).
- Priority and reason — P2 (`UX-031`). Manager export (`WEB-015`–`WEB-018`), department Excel import/delete (`WEB-030`, `WEB-031`), and access-code creation (`WEB-033`) currently drop active table date filters, fail silently on Blob HTTP 500 errors, hide the file input from keyboard Tab navigation, omit department deletion UI, allow past expiry dates, contain copy/validation typos, and retain orphan stub/selector routes.

## Related audit findings

- [UX-031](../audits/CUCSUR-UX-015.md#session-10-evidence) (P2, `WEB-015`–`WEB-018`, `WEB-030`–`WEB-031`, `WEB-033`):
  - `ReportExportModal.vue` requires picking a preset `Periodo`, drops active table `startDate`/`endDate` filters despite promising `"los filtros actuales de la tabla"`, and surfaces `null` error text on HTTP 500 responses fetched with `responseType: 'blob'`.
  - `DepartmentImportModal.vue` uses `input[type="file"].hidden` (`display: none`), blocking keyboard Tab focus on the dropzone.
  - `WEB-030` exposes no Delete Department UI even though `DELETE /departments/delete/:id` already exists in the API (`apps/api/src/modules/departments/departments.service.ts#L583-L609`).
  - `apps/web/app/pages/manager/access-codes/new.vue` (`WEB-033`) lacks `min` on the expiry date input, shows generic `"Selecciona una opción..."` validation copy, contains `"Personal de Mantenimiento.."` (`..` typo) and `"Área seleccionado"`, and leaks developer-facing fallback copy mentioning `"backend"` / `"endpoint"`.
  - Orphan routes confirmed via `/grill-me`: `apps/web/app/pages/manager/stats/{index,by-area,by-technician,export,resolution-time}.vue` and `apps/web/app/pages/{head,member,technician}/reports/new.vue` (plus `TypeSelector.vue`, only referenced by those `new.vue` pages).

## Confirmed decisions (`/grill-me`)

1. **Delete Department (`WEB-030`)** — Included: add `"Eliminar departamento"` button on manager department detail with a confirmation modal; disable it or show a clear notice when the department has associated reports (`_count.reports > 0`), matching the API's `400` referential-integrity rule.
2. **Orphan `/manager/stats/*` stubs** — Delete all 5 stub pages (`index`, `by-area`, `by-technician`, `export`, `resolution-time`).
3. **Orphan `/{head,member,technician}/reports/new.vue` pages** — Delete all 3 pages and `apps/web/app/components/reports/TypeSelector.vue` (only used by `head/reports/new.vue` and `member/reports/new.vue`).
4. **`ReportExportModal.vue` date filters** — Allow exporting with active table `startDate`/`endDate` without requiring a preset `Periodo`. If the user selects a preset `Periodo`, it overrides the table date range and displays a clear notice explaining the override.

## Current behavior

At `origin/main` (after PR #67 `9d6ca49`):
- Exporting reports from `/manager/reports/{faults,services}` (active or history) disables the export button until a preset `Periodo` is chosen, discards active `startDate`/`endDate` query filters, and displays no parsed server message when the export endpoint returns an HTTP 500 JSON error under `responseType: 'blob'`.
- On `/manager/departments`, `DepartmentImportModal.vue` hides `<input type="file">` with `class="hidden"` so keyboard users cannot Tab to the file selector.
- On `/manager/departments/:id`, there is no UI action to call `DELETE /departments/delete/:id`.
- On `/manager/access-codes/new`, `<input type="date">` accepts past dates, empty role validation is generic, header/selection strings have Spanish typos (`".."` / `"Área seleccionado"`), and fallback errors mention `"backend"` / `"endpoint"`.
- Five `/manager/stats/*` stub pages and three `/{head,member,technician}/reports/new.vue` selector pages remain unlinked in the codebase.

## Expected behavior

- `ReportExportModal.vue` allows exporting using active table `startDate`/`endDate` filters without forcing a preset `Periodo`; when a preset `Periodo` is picked, it overrides the table range with a clear notice; HTTP 500 JSON errors under `responseType: 'blob'` are parsed and shown in a `role="alert"` message.
- `DepartmentImportModal.vue` replaces `hidden` on `<input type="file">` with `sr-only` and adds a visible `focus-within` / `has-[:focus-visible]` focus ring on the dropzone so keyboard users can Tab to it and press `Enter`/`Space`.
- Manager department detail (`WEB-030`) includes `"Eliminar departamento"` with a confirmation modal, explaining that deletion is blocked when associated reports exist and handling API `400`/`500` errors inline before redirecting to `/manager/departments` on success.
- `/manager/access-codes/new` sets `min` to today on the expiry date input (and validates non-past dates), fixes the `".."` and `"Área seleccionada"` Spanish copy, replaces generic validation with clear field-specific messages, and replaces developer-facing `"backend"`/`"endpoint"` fallbacks with plain campus Spanish copy.
- Orphan routes `/manager/stats/{index,by-area,by-technician,export,resolution-time}.vue`, `/{head,member,technician}/reports/new.vue`, and unused `TypeSelector.vue` are removed.

## Scope

- **Slice 1 (Web):** `ReportExportModal.vue` date-filter preservation + Blob error parsing, `DepartmentImportModal.vue` keyboard-accessible `sr-only` file input + focus ring, `WEB-030` Delete Department UI + confirmation modal, `/manager/access-codes/new` date `min` + Spanish copy/validation cleanup, orphan route cleanup, and Playwright E2E regression tests.

## Out of scope

- Mobile app changes (manager exports, department import/delete, and access codes are web-only operational surfaces).
- API changes (verify `GET /reports/export` supports `startDate`/`endDate` query params before editing; `DELETE /departments/delete/:id` already exists).
- Global contrast token updates (`CUCSUR-DS-029`) and app-wide landmark/dialog sweep (`CUCSUR-DS-042`).

## Dependencies

- None (all prerequisites and design decisions are confirmed on `origin/main`).

## Affected files

- `apps/web/app/components/reports/ReportExportModal.vue`
- `apps/web/app/components/department/DepartmentImportModal.vue`
- `apps/web/app/components/department/DepartmentDetail.vue` (or `apps/web/app/pages/manager/departments/[id].vue`)
- `apps/web/app/pages/manager/access-codes/new.vue`
- Remove: `apps/web/app/pages/manager/stats/*.vue`, `apps/web/app/pages/{head,member,technician}/reports/new.vue`, `apps/web/app/components/reports/TypeSelector.vue`
- `apps/web/tests/e2e/report-role-actions.spec.ts` (or dedicated export/admin spec)
- `docs/tasks/CUCSUR-WEB-040.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-web-040-exports-import-codes` | `ReportExportModal` date-filter preservation + Blob error parsing, `DepartmentImportModal` `sr-only` keyboard file input, `WEB-030` Delete Department modal, `access-codes/new` `min` date + Spanish copy/validation fixes, orphan route removal, Playwright E2E | None |

## Acceptance criteria

- [x] Given a manager opens `ReportExportModal` with active `startDate`/`endDate` filters on `WEB-015`–`WEB-018`, when they export without picking a preset `Periodo`, then the request preserves `startDate`/`endDate`; when they pick a preset `Periodo`, a clear notice explains that it overrides the table range.
- [x] Given the export endpoint returns HTTP 500 JSON under `responseType: 'blob'`, then `ReportExportModal` parses the blob text and shows a clear `role="alert"` error message instead of blank/null text.
- [x] Given a keyboard user opens `DepartmentImportModal`, then they can Tab to the file input and see a clear focus ring on the dropzone.
- [x] Given a manager views a department with zero reports on `WEB-030`, they can confirm deletion and return to `/manager/departments`; if the department has associated reports, deletion is disabled or shows a clear notice explaining why.
- [x] Given a manager opens `/manager/access-codes/new`, then the date input sets `min` to today, rejects past dates, fixes `".."` and `"Área seleccionada"` typos, and shows campus Spanish validation/fallback errors without `"backend"`/`"endpoint"`.
- [x] Given the orphan routes are removed, `/manager/stats/*`, `/{head,member,technician}/reports/new.vue`, and `TypeSelector.vue` no longer exist and the web build succeeds with zero broken references.

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `fix/cucsur-web-040-exports-import-codes` (from `9d6ca49`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`; `playwright test ... -g "CUCSUR-WEB-040" --workers=1`; `git -c core.whitespace=cr-at-eol diff --check` | Build **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1). Full run: 35/38 passed (tests 1–35 passed; test 36 initially looked on `/manager/departments` instead of `/manager/departments/new`). After fixing the route/button locator, `-g "CUCSUR-WEB-040"` passed **4/4 (8.7s)**. Whitespace clean. Live API check pending; `UX-031` stays open until integrated and live-verified. | Pending PR |

## Follow-up tasks

- Remaining unblocked tasks after `CUCSUR-WEB-040`: `CUCSUR-DS-042` (accessible structure) and `CUCSUR-DS-019` (form feedback definition).
