# CUCSUR-UX-037 · Head decisions: modal reset, department context and visible rejection reasons

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`) for Slice 1; mobile engineering (`cucsur-mobile`) for Slice 2; independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review`: Web PR #56 `4c3551b` and Mobile PR #57 `3e279fb` merged on `origin/main`; live/device QA open).
- Priority and reason — P2 (`UX-023`, `UX-024`). Decision modals leak stale errors on `Escape`/backdrop close and validate optional comments on the first character; `DepartmentCard` hardcodes a manager-only user route; multi-department pending badges stay stale after decisions; and rejection reasons are buried inside the bottom history timeline for Members.

## Related audit findings

- [UX-023](../audits/CUCSUR-UX-015.md#session-07-evidence) (P2): Decision modal validation timing, shared `errorMessage` leak on `Escape`/backdrop dismiss, missing `for`/counter/toast on web, and mobile error-clear/copy/`maxLength`/invalidation gaps (`WEB-020`, `MOB-015`).
- [UX-024](../audits/CUCSUR-UX-015.md#session-07-evidence) (P2): Hardcoded `/manager/users/:id` link in `DepartmentCard.vue`, stale multi-department pending badges after decisions, mobile Head home gaps (`MOB-005` un-debounced search, `Todas` page reset, typo `"Aquí esta"`), and buried rejection reason on `WEB-019`/`MOB-014`.

## Current behavior

At `a065ecd`:
- On `WEB-020` (`/head/reports/:id`), typing 1 character in the optional Approve comment immediately triggers a min-length error, dismissing Approve after HTTP 500 via `Escape`/backdrop leaks its error banner into Reject (shared `errorMessage` ref), Reject lacks `maxlength`/counter and label `for`, and successful decisions show no toast.
- On `WEB-028`, `DepartmentCard.vue` links assigned Head names to `/manager/users/:id`, bouncing non-manager Heads back to `/head`. Decisions on `WEB-020` do not refresh `my-headed-departments` pending badge counts.
- On `WEB-019` / `MOB-014`, Members only see a `REJECTED` report's rejection reason inside the bottom history timeline with no top summary callout.
- On `MOB-015` (`report-transition-sheet.tsx`), `onChangeText` never clears validation errors, copy contains `"del Servicios Generales"`, counter/`maxLength` are missing, and `useReportTransition` does not invalidate `departmentKeys.my()` or `stats`.
- On `MOB-005` (`(head)/(tabs)/index.tsx`), search is un-debounced, tapping `Todas (N)` does not reset `page` to `1`, and subtitle has `"Aquí esta"`.

## Expected behavior

- Decision modals isolate and reset their own error/input state on every dismiss path (cancel, `Escape`, backdrop click, success); comments validate on blur/submit and clear errors on edit; labels use `for`/`id`, Reject shows `maxlength="250"` with a live character counter, and successful decisions show confirmation toast feedback.
- `DepartmentCard.vue` only navigates to `/manager/users/:id` for `Role.MANAGER` (rendering static text for Head without nested interactive elements).
- Multi-department pending badge counts refresh after Approve/Reject decisions on both clients (`my-headed-departments` on web; `departmentKeys.my()` + `stats` invalidation on mobile).
- `REJECTED` reports display a clear, concise rejection-reason summary callout near the top of report detail on both clients (using the latest `REJECTED` history entry when present).
- Mobile `MOB-005` debounces search, resets `page` to `1` when clearing to `Todas`, and fixes `"Aquí está"`. Mobile `MOB-015` fixes `"de Servicios Generales"`, clears validation errors on typing, and displays `maxLength` + character counter.

## Scope

- **Slice 1 (Web):** `apps/web/app/pages/head/reports/[id].vue`, `apps/web/app/components/department/DepartmentCard.vue`, `apps/web/app/components/reports/ReportDetail.vue` (top rejection-reason callout for `REJECTED`), `apps/web/app/components/Modal.vue` (ensure `role="dialog"`/`aria-modal="true"` if not yet added, without duplicating `CUCSUR-DS-042` sweep), and Playwright E2E regression tests.
- **Slice 2 (Mobile):** `apps/mobile/src/components/reports/report-transition-sheet.tsx`, `apps/mobile/src/hooks/use-reports.ts` (`departmentKeys.my()` + `stats` invalidation in transition mutation), `apps/mobile/src/app/(head)/(tabs)/index.tsx`, `apps/mobile/src/components/reports/report-details.tsx` (top rejection-reason callout), `tsc --noEmit`, and unit tests.

## Out of scope

- Full app-wide dialog/landmark/reduced-motion audit (`CUCSUR-DS-042`).
- Manager reopen/priority/assignment modal polish (`CUCSUR-UX-038`).
- Live report-detail comprehension items beyond the `REJECTED` reason callout (`CUCSUR-UX-036`).

## Dependencies

- [CUCSUR-UX-022](CUCSUR-UX-022.md) (web PR #31 `da6414e`, mobile PR #32 `ae61f1e`).
- [CUCSUR-UX-026](CUCSUR-UX-026.md) (web PR #51 `e0de92b`, mobile PR #52 `4d0ff06`).

## Affected files

- `apps/web/app/components/Modal.vue`
- `apps/web/app/pages/head/reports/[id].vue`
- `apps/web/app/components/department/DepartmentCard.vue`
- `apps/web/app/components/reports/ReportDetail.vue`
- `apps/web/tests/e2e/report-role-actions.spec.ts`
- `apps/mobile/src/components/reports/report-transition-sheet.tsx`
- `apps/mobile/src/hooks/use-reports.ts`
- `apps/mobile/src/app/(head)/(tabs)/index.tsx`
- `apps/mobile/src/components/reports/report-details.tsx`
- `apps/mobile/src/utils/rejection-reason.ts`
- `apps/mobile/tests/rejection-reason.test.mjs`
- `docs/tasks/CUCSUR-UX-037.md`, `docs/tasks/CUCSUR-UX-038.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-037-web-head-decisions` | Isolated/resettable Approve & Reject modal state, blur/submit validation, counters/toast, role-safe `DepartmentCard` Head link, `my-headed-departments` refresh, top `REJECTED` reason callout, Playwright E2E | None |
| Mobile | `fix/cucsur-ux-037-mobile-head-decisions` | Transition sheet error-clear/copy/counter, `departmentKeys.my()` + `stats` invalidation, `MOB-005` search debounce + `Todas` page reset + accent fix, top `REJECTED` reason callout, `tsc --noEmit` + unit tests | Web slice merged |

## Acceptance criteria

- [ ] Given Approve fails with HTTP 500 and is dismissed via `Escape`, backdrop click, or Cancel, when Reject is opened, then no Approve error banner leaks into Reject.
- [ ] Given a Head types 1 character in optional Approve comment, then no min-length error appears until blur/submit, and typing clears prior errors.
- [ ] Given a Head approves or rejects a fault in a multi-department view, then `my-headed-departments` pending badge counts refresh immediately on web and mobile.
- [ ] Given a Head views `DepartmentCard`, then clicking the Head name does not navigate to `/manager/users/:id`.
- [ ] Given a `REJECTED` report has a rejection comment in history, then web and mobile show that reason in a visible callout near the top of report detail.
- [ ] Given mobile Head searches on `MOB-005` or taps `Todas`, then search is debounced and `page` resets to `1`.

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test --workers=1`.
- Mobile: `pnpm --filter reportes-mobile exec tsc --noEmit` and `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `abe3309` (`fix/cucsur-ux-037-web-head-decisions`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1` | Build exit 0 (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1). Playwright `report-role-actions.spec.ts` **25/25 passed (31.7s)** covering isolated Approve/Reject modal errors on `Escape`, blur/submit validation, `for`/`id` + `maxlength="250"` + counter, `Modal.vue` dialog ARIA, toast confirmation, `my-headed-departments` refresh, top `REJECTED` reason callout, and role-gated `DepartmentCard` Head link. `cucsur-reviewer` Approved with notes. Live API check pending. | PR #56 / `4c3551b` |
| Mobile | `4c3551b` (`fix/cucsur-ux-037-mobile-head-decisions`) | `pnpm --filter reportes-mobile exec tsc --noEmit`; `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` | `tsc --noEmit` exit 0 (0 diagnostics); `node --test` **37/37 passed** (incl. 2 new tests in `tests/rejection-reason.test.mjs`). Fixed `report-transition-sheet.tsx` error-clear on typing, `"de Servicios Generales"` copy, `maxLength` + character counter, `Input.Label className="mb-0"`, and `${action}-${isOpen}` remount key; invalidated `departmentKeys.my()`, `['faults-stats']`, and `['services-stats']` in `useReportTransition` and `useAssignReport`; debounced `MOB-005` search, reset `page` to `1` on `Todas`, fixed `"Aquí está tu resumen."`; added `utils/rejection-reason.ts` and top `Motivo del rechazo` callout in `report-details.tsx` (`#b91c1c` light / `brand.danger` dark, `changedBy.name` in `accessibilityLabel`). Android/iOS device QA pending. | PR #57 / `3e279fb` |

## Follow-up tasks

- Successor brief [CUCSUR-UX-038](CUCSUR-UX-038.md) is active (`Review`, Web Slice 1 ready locally).
