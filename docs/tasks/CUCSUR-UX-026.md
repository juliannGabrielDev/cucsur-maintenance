# CUCSUR-UX-026 · Administrative writes, error recovery and read-only mobile polish

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`) for Slice 1; mobile engineering (`cucsur-mobile`) for Slice 2; independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Ready`, unblocked by the mobile pilot boundary approved in [CUCSUR-PROD-016](CUCSUR-PROD-016.md)).
- Priority and reason — P1 (`UX-022`, `UX-030`). Failed administrative saves/deletes on web silently swallow HTTP errors or exit edit mode, Head views trigger unauthorized manager-only API calls, and mobile admin read-only screens swallow load errors and render unthemed dark-mode icons.

## Related audit findings

- [UX-022](../audits/CUCSUR-UX-015.md#session-07-evidence) (P1): Web `DepartmentDetail` omits private-code validation, swallows HTTP 400/save errors to `console.error`, states `"fallas y solicitudes"` require approval, fires manager-only `/reports/list` & `/users/list` for Head, and omits label `for`/`aria-pressed`; mobile `MOB-022` ignores `isError` (rendering empty/not-found) and uses unthemed dark-mode icons.
- [UX-030](../audits/CUCSUR-UX-015.md#session-10-evidence) (P1): Web `UserDetail` `saveAccount` swallows HTTP 500 and silently exits edit mode; `/manager/access-codes` `executeDelete` swallows errors and skips stats refresh, and `copyCode` lacks `try/catch`; mobile `MOB-020`–`MOB-022` ignore `isError`, and `MOB-021` uses unthemed dark-mode icons and deactivates users without confirmation.
- Product boundary ([CUCSUR-PROD-016](CUCSUR-PROD-016.md)): keep mobile user and department administration read-only/unchanged in scope during the pilot (no new creation/editing flows on mobile; fix error recovery, dark-mode icon theming, and destructive confirmation only).

## Current behavior

At `334d1f2`:
- On web `DepartmentDetail.vue`, saving a private department without an enrollment code or hitting an API error logs to `console.error` with no visible error banner; Head views issue unnecessary manager-scoped queries; approval copy still mentions services (`"fallas y solicitudes"`).
- On web `UserDetail.vue`, `saveAccount` catches HTTP 500 without surfacing feedback and exits edit mode; on `/manager/access-codes`, deleting a code swallows API failures and leaves KPI stats stale, while clipboard copy has no error handling.
- On mobile `MOB-020`–`MOB-022` (`(manager)/(tabs)/users.tsx`, `(manager)/(tabs)/departments.tsx`, `(manager)/users/[id].tsx`, `(manager)/departments/[id].tsx`), `isError` is not rendered with `ErrorState` + retry, several icons use hardcoded dark colors in dark mode, and user deactivation lacks confirmation.

## Expected behavior

- Web department, user, and access-code mutations retain edit context on failure, surface accessible `role="alert"` / toast error messages, allow retry, refresh affected stats after deletion, guard Head-only queries, validate private department codes, and use accurate fault-only approval copy.
- Mobile admin screens (`MOB-020`–`MOB-022`) render `ErrorState` with retry on load failures instead of empty/not-found states, theme all icons via `colors.onSurface` / `colors.onSurfaceVariant`, and confirm before deactivating a user.

## Scope

- **Slice 1 (Web):** `DepartmentDetail.vue`, `UserDetail.vue`, `pages/manager/access-codes/index.vue`, and Playwright E2E regression tests.
- **Slice 2 (Mobile):** `(manager)/(tabs)/users.tsx`, `(manager)/(tabs)/departments.tsx`, `(manager)/users/[id].tsx`, `(manager)/departments/[id].tsx` (plus shared detail components if used), and unit tests / `tsc --noEmit`.

## Out of scope

- Adding new mobile user/department/access-code creation or full editing flows (deferred post-pilot per `CUCSUR-PROD-016`).
- Delete Department UI and export modal enhancements (`CUCSUR-WEB-040`).

## Dependencies

- [CUCSUR-PROD-016](CUCSUR-PROD-016.md) (`Done`, PR #46 `93d15e6`).
- Branch from current `main` after `CUCSUR-MOB-018` integrates.

## Affected files

- `apps/web/app/components/department/DepartmentDetail.vue`
- `apps/web/app/components/user/UserDetail.vue`
- `apps/web/app/pages/manager/access-codes/index.vue`
- `apps/web/tests/e2e/report-role-actions.spec.ts`
- `apps/mobile/src/app/(manager)/(tabs)/users.tsx`, `departments.tsx`, `(manager)/users/[id].tsx`, `(manager)/departments/[id].tsx` (and referenced detail components)
- `docs/tasks/CUCSUR-UX-026.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-026-web-admin-writes` | Fix `DepartmentDetail`, `UserDetail`, and `/manager/access-codes` error retention, validation, stats refresh, Head query gating, and Playwright E2E | None |
| Mobile | `fix/cucsur-ux-026-mobile-admin-recovery` | Add `ErrorState` + retry, dark-mode icon theming, and deactivate confirmation on `MOB-020`–`MOB-022` with `tsc` + unit checks | Web slice merged |

## Acceptance criteria

- [x] Given web `DepartmentDetail` or `UserDetail` save fails with HTTP 400/500, then edit mode and entered inputs remain intact, an accessible `role="alert"` error is shown, and retry succeeds.
- [x] Given a Head views `DepartmentDetail`, then no unauthorized manager-only `/reports/list` or `/users/list` requests fire and approval copy references faults only.
- [x] Given `/manager/access-codes` delete fails, then an error is surfaced without losing the code; when delete succeeds, stats refresh alongside the list.
- [x] Given mobile `MOB-020`–`MOB-022` fail to load, then `ErrorState` with retry renders instead of empty/not-found states, icons adapt to dark mode, and user deactivation requires confirmation.

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test`.
- Mobile: `pnpm --filter reportes-mobile exec tsc --noEmit` and `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `fix/cucsur-ux-026-web-admin-writes` | Verified locally (`nuxt build` exit 0; Playwright `report-role-actions.spec.ts` **18/18 passed (23.1s)**). Covers `DepartmentDetail` private-code validation, HTTP 500 error retention & retry, Head query gating (including `DepartmentHeadSelectModal` `v-if="isManager"`), fault-only approval copy, label `for`/`aria-pressed`; `UserDetail` `saveAccount` HTTP 500 error retention & retry plus `role="alert"` and labels; `/manager/access-codes` clipboard `try/catch`, delete HTTP 500 error retention without losing the code, and stats refresh on successful delete. | PR #51 / `e0de92b` |
| Mobile | `fix/cucsur-ux-026-mobile-admin-recovery` | Verified locally (`tsc --noEmit` exit 0, 0 diagnostics; `node --test tests/*.test.mjs` **32/32 passed**). Added `ErrorState` + retry (`Promise.allSettled`) across `(manager)/(tabs)/users.tsx`, `(manager)/(tabs)/departments.tsx`, `user-details.screen.tsx`, and `department-details.screen.tsx`; themed dark-mode icons (`colors.onSurface` / `colors.onSurfaceVariant`) and added `isError` alerts/reset in `user-details.tsx` and `department-details.tsx`; added destructive `useCustomAlert` confirmation before deactivating a user in `user-details.tsx`. Android/iOS device QA pending. | Pending PR |

## Follow-up tasks

- Successor brief [CUCSUR-UX-032](CUCSUR-UX-032.md) (`Ready`, not started) prepared for the next session.
