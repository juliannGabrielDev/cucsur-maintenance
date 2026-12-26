# CUCSUR-API-030 · Lifecycle handoff notifications and displaced-technician recovery

## Status and ownership

- Owner and reviewer — Backend API (`cucsur-api`) for slice 1; client engineering (web and mobile) for slice 2.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Ready` — recipient matrix approved via `/grill-me`).
- Priority and reason — P1 (`UX-038`). Across 11 report operations, `ReportsService` currently notifies on only 4, leaving Members, Department Heads, Managers, and displaced Technicians unaware of critical handoffs.

## Related audit findings

- [UX-038](../audits/CUCSUR-UX-015.md#session-13-evidence) (P1): confirmed in Session 13.

## Approved recipient matrix

Every notification follows three invariants:
1. **No self-notification:** never notify the actor (`user.id`) who executed the operation.
2. **Best-effort outside the transaction:** emit notifications after `prisma.$transaction(...)` commits inside `try/catch` with `logger.warn`, so a delivery failure never rolls back a committed state change.
3. **Deduplicated per event:** each recipient receives at most one notification per transition.

| Operation / Event | Creator (Member) | Department Head (owning dept) | Manager (`MANAGER` role) | Technician |
| --- | --- | --- | --- | --- |
| `create` → `PENDING_APPROVAL` | — | Active heads of `report.departmentId` | — | — |
| `create` → `APPROVED` (service / direct) | — | — | Active `MANAGER` users | — |
| `approve` (`→ APPROVED`) | Yes | — | Active `MANAGER` users | — |
| `reject` (`→ REJECTED`) | Yes (includes rejection reason) | — | — | — |
| `assign` (`→ ASSIGNED`) | Yes | — | — | New technician (existing) |
| `reassign` (`→ ASSIGNED`) | — | — | — | New technician (existing) **+** displaced previous technician (`"Reporte reasignado a otro técnico"`, no broken report link) |
| `start` (`→ IN_PROGRESS`) | — | — | — | — |
| `addWorkLog` (`requiresManagerAttention: true`) | — | — | Active `MANAGER` users (existing) | — |
| `resolve` (`→ RESOLVED`) | Yes | — | Active `MANAGER` users | — |
| `close` (`→ CLOSED`) | Yes | — | — | — |
| `reopen` (`→ ASSIGNED` / `IN_PROGRESS`) | — | — | — | Assigned technician (existing) |
| `cancel` (`→ CANCELLED`) | Yes (only when cancelled by another user) | Active heads of `report.departmentId` (only when previous status was `PENDING_APPROVAL`) | — | — |
| `updatePriority` | — | — | — | — |

## Scope

- **Slice 1 (API):** `apps/api/src/modules/reports/reports.service.ts` + helper/service method on `NotificationsService` if needed (e.g. notifying active `DEPARTMENT_HEAD` users of a specific department, excluding `actorId`), plus unit tests in `apps/api/src/modules/reports/` and E2E verification in `apps/api/test/pilot.e2e.cjs`.
- **Slice 2 (Web + Mobile):** Render a clear `"Este reporte fue reasignado o ya no tienes acceso."` recovery message with a role-safe return link when report detail returns HTTP `403`, and handle displaced-technician notifications without a broken link to `403`.

## Out of scope

- Full redesign of the web/mobile notification inbox (`CUCSUR-MOB-031` / `CUCSUR-WEB-041`).
- Top-of-detail owner/next-step callout banner (`CUCSUR-UX-036`).
- Notifying Managers on `CANCELLED` or `IN_PROGRESS` (explicitly excluded in `/grill-me`).

## Dependencies

- No blockers. Branch from `main` (`cc3be80`).

## Affected files

- Slice 1 (API): `apps/api/src/modules/notifications/notifications.service.ts`, `apps/api/src/modules/reports/reports.service.ts`, `apps/api/src/modules/reports/reports.transitions.spec.ts` (or new `reports.notifications.spec.ts`), `apps/api/test/pilot.e2e.cjs`.
- Slice 2 (Web + Mobile): `apps/web/app/components/reports/ReportDetail.vue`, `apps/mobile/src/components/reports/report-details.tsx`, and relevant E2E/unit tests.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| API | `feat/cucsur-api-030-handoff-notifications` | Implement approved recipient matrix in `ReportsService` & `NotificationsService` with self-notification suppression and unit/E2E tests | None |
| Web + Mobile | `fix/cucsur-api-030-reassigned-403-recovery` | Clear 403 recovery message on report detail and safe handling of displaced-technician notifications | API slice merged |

## Acceptance criteria

- [ ] Given a `PENDING_APPROVAL` fault is created, then active `DEPARTMENT_HEAD` users of that department (excluding creator) are notified, and unrelated department heads / managers are not.
- [ ] Given an `APPROVED` report arrives (via `create` or `approve`), then active `MANAGER` users (excluding actor) are notified; on `approve`, the creator is also notified.
- [ ] Given a report is `REJECTED`, then the creator (excluding actor) is notified with the rejection reason.
- [ ] Given a report is assigned, then both the new technician and the creator (excluding actor) are notified.
- [ ] Given a report is reassigned from Tech A to Tech B, then Tech B receives the assignment notification and Tech A receives a `"Reporte reasignado a otro técnico"` notification without a broken link to the report.
- [ ] Given a report is `RESOLVED`, then the creator and active `MANAGER` users (excluding actor) are notified.
- [ ] Given a report is `CLOSED`, then the creator (excluding actor) is notified.
- [ ] Given a report is `CANCELLED` by another user, then the creator is notified; if the previous status was `PENDING_APPROVAL`, active `DEPARTMENT_HEAD` users of that department (excluding actor) are also notified; `MANAGER` is not notified.
- [ ] Given a notification delivery error occurs, then the committed DB transition is preserved and a warning is logged.
- [ ] Given Tech A opens a report detail returning HTTP `403` on web or mobile, then a clear reassigned/no-access recovery message is shown with a role-safe return link.

## Regression tests

- API units: `pnpm --filter reportes-backend test` and `pnpm --filter reportes-backend build`.
- API E2E (on disposable PostgreSQL): `pnpm --filter reportes-backend test:e2e`.
- Client slice (after API merge): web build + Playwright, mobile `tsc --noEmit` + unit tests.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| API | `feat/cucsur-api-030-handoff-notifications` | `pnpm --filter reportes-backend test`, `pnpm --filter reportes-backend build`, `prisma migrate deploy` + `pnpm --filter reportes-backend test:e2e` on disposable `postgres:16-alpine` | **14/14 unit suites (127/127 passed)**, `nest build` exit 0, **19/19 migrations**, **17/17 E2E passed (0 failed)**. | PR #42 (`557f1dc`) |
| Web + Mobile | `fix/cucsur-api-030-reassigned-403-recovery` (from `557f1dc`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`, `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`, `pnpm --filter reportes-mobile exec tsc --noEmit`, `pnpm --filter reportes-mobile exec node --test tests/report-access-error.test.mjs ...` | Web build exit 0, Playwright **12/12 passed (14.6s)**, mobile `tsc --noEmit` exit 0, mobile units **23/23 passed**. Android/iOS device QA pending. | Pending PR |

## Follow-up tasks

- `CUCSUR-MOB-031` (`UX-032`, native inbox) and `CUCSUR-WEB-041` (`UX-034`, web inbox) unblock after `CUCSUR-API-030` integrates.
