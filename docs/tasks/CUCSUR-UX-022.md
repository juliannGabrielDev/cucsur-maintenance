# CUCSUR-UX-022 · Match report actions and fetches to API role/state rules

## Status and ownership

- Owner and reviewer — Client engineering (web and mobile) with API permission verification (`cucsur-reviewer` for access/role checks).
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Ready`).
- Priority and reason — P1 (`UX-018`). Exposing forbidden actions or firing unauthorized reads causes avoidable HTTP 403 errors and misleading recovery states across roles.

## Related audit findings

- [UX-018](../audits/CUCSUR-UX-015.md#session-06-evidence) (P1): confirmed in Sessions 06, 07, 08, 09 and 13.
- Related rules: [REPORTING.md](../product/REPORTING.md) and API `ReportsService` / `ReportsController` guards.

## Current behavior

At `c58f362`:

- **Web report detail (`ReportDetail.vue` / `WEB-019`–`WEB-022`):**
  - Fires `/users/technician/list` unconditionally on non-manager detail pages, causing HTTP 403.
  - Exposes Head `RECHAZAR` on `APPROVED` faults (fails with API 403).
  - Omits Manager `RECHAZAR` on `APPROVED` services.
- **Mobile report detail (`report-details.tsx` / `MOB-014`–`MOB-017`):**
  - Exposes Head `RECHAZAR` on `APPROVED` faults.
  - Shows Technician `"Agregar Comentario"` on any status including unassigned/closed reports.
  - Omits Manager priority editing on report detail (`MOB-017`).

## Expected behavior

- Each client only renders actions allowed for the signed-in user's role, report type and current status per the API role/state matrix.
- Non-manager web detail pages never request `/users/technician/list`.
- Head cannot trigger `RECHAZAR` on `APPROVED` faults on either client.
- Manager can reject `APPROVED` services on web and edit report priority on mobile (`MOB-017`) where allowed by the API.
- Technician only sees `"Agregar Comentario"` (add work log) on active assigned reports owned by that technician.

## Scope

- Web report detail action visibility and technician-list fetch guard.
- Mobile report detail action visibility (Head reject, Technician work log) and Manager priority editing parity.
- Automated role/state matrix regression checks (web Playwright + mobile unit/helper test).

## Out of scope

- Safe reassignment, inactive technician filtering and raw IDs (`CUCSUR-UX-023` / `UX-025`).
- Error-banner reset on modal `Escape` (`CUCSUR-UX-037` / `UX-023`).
- Detail error retry and 403 vs 404 wording (`CUCSUR-UX-036` / `UX-021`).
- Notification handoffs (`CUCSUR-API-030` / `UX-038`).

## Dependencies

- No task blockers. Start only after verifying `CUCSUR-UX-021` integration on `origin/main` and confirming API role/state matrix in `apps/api/src/modules/reports/`.
- Android and iOS runtime verification require attached devices/emulators (record explicitly if blocked).

## Affected files

- Web: `apps/web/app/components/reports/ReportDetail.vue` (or its role wrappers under `apps/web/app/pages/*/reports/[id].vue`) and `apps/web/tests/e2e/`.
- Mobile: `apps/mobile/src/components/reports/report-details.tsx` (and related priority sheet/helper) and `apps/mobile/tests/`.
- Reference: `apps/api/src/modules/reports/` and `docs/product/REPORTING.md`.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-022-web-role-actions` | Gate `/users/technician/list` to Manager, hide Head Reject on `APPROVED` faults, expose Manager Reject on `APPROVED` services, add Playwright checks | `CUCSUR-UX-021` web/mobile merged or approved base |
| Mobile | `fix/cucsur-ux-022-mobile-role-actions` | Gate Head Reject and Technician work-log action, add Manager priority editing parity, add helper tests and document Android/iOS checks | Web slice integrated |

## Acceptance criteria

- [x] Given a Member, Head or Technician opens report detail on web, when the page loads, then zero requests are sent to `/users/technician/list`.
- [x] Given a Department Head views an `APPROVED` fault on web or mobile, when checking available actions, then `RECHAZAR` is not offered. (Web Playwright + mobile helper test verified; Android/iOS device runtime pending.)
- [x] Given a Manager views an `APPROVED` service on web, when checking available actions, then `RECHAZAR` is offered and triggers the authorized transition.
- [x] Given a Technician views an unassigned, `RESOLVED` or `CLOSED` report on mobile, when checking available actions, then `"Agregar Comentario"` is not offered. (Helper test verified; Android/iOS device runtime pending.)
- [x] Given a Manager views a mutable report on mobile (`MOB-017`), when updating priority, then the authorized API call succeeds and reflects the updated value. (`PrioritySheet` + `useUpdateReportPriority` wired; live device check pending.)
- [x] API authorization remains enforced server-side (no API weakening).

## Regression tests

- From root: `pnpm --filter reportes-web build`, `pnpm --filter reportes-web exec playwright test`, `pnpm --filter reportes-mobile exec tsc --noEmit`, targeted unit tests and `git diff --check`.
- Manual Android and iOS checks per OS for Head `APPROVED` fault, Technician non-assigned/closed work log, and Manager priority edit.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `fix/cucsur-ux-022-web-role-actions` from `82f59c3` | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test`; `git diff --check` | Build exit 0 (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1); Playwright **17/17 passed (9.6s)** including new `report-role-actions.spec.ts` covering zero `/users/technician/list` fetches for Member/Head/Technician (SSR + client), Head `Rechazar` hidden on `APPROVED` fault and visible on `PENDING_APPROVAL`, and Manager `Rechazar` on `APPROVED` service triggering `PATCH /reports/:id/reject` + technician list fetch. Live API run not executed. | PR #31 / `da6414e` |
| Mobile | `fix/cucsur-ux-022-mobile-role-actions` from `da6414e` | `pnpm --filter reportes-mobile exec node --test tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`; `pnpm --filter reportes-mobile exec tsc --noEmit` | Unit tests **13/13 passed** (4 role-actions + 3 service-description + 6 registration); `tsc --noEmit` **exit 0** (0 diagnostics). Android/iOS device runtime checks and live API submission not run on this Linux host. | Pending maintainer push/PR/merge |

## Follow-up tasks

- After `CUCSUR-UX-022` integrates, `CUCSUR-UX-023` (`UX-025`, safe reassignment) becomes unblocked. Prepare `docs/tasks/CUCSUR-UX-023.md` at the final slice of `CUCSUR-UX-022`.
