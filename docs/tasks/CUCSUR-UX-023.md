# CUCSUR-UX-023 · Safe technician reassignment and active-staff filtering

## Status and ownership

- Owner and reviewer — Client engineering (web and mobile) with API audit-history verification (`cucsur-reviewer`).
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Ready`).
- Priority and reason — P1 (`UX-025`). Offering inactive technicians, leaking selection state across reports, or showing raw user IDs in history causes failed or misdirected reassignments.

## Related audit findings

- [UX-025](../audits/CUCSUR-UX-015.md#session-08-evidence) (P1): confirmed in Session 08.

## Current behavior

At `c58f362`:

- **Mobile (`AssignTechnicianSheet` / `MOB-017`):**
  - Omits `isActive: true` when fetching technicians, listing inactive staff without a badge.
  - Never resets selected technician/comment/filter state between reports or after closing.
- **Web (`ReportDetail.vue` / `WEB-022` and API history):**
  - Reassign dialog keeps the `"Asignar Técnico"` title.
  - Allows selecting the currently assigned technician as the reassignment target.
  - History logs raw user IDs instead of human-readable names when recording reassignments (verify API message format before editing).

## Expected behavior

- Both clients only offer active technicians (`isActive: true`) during assignment and reassignment.
- Selection, comment, search and filter state reset cleanly when opening/closing the sheet/modal or switching reports.
- Reassign dialogs clearly label `"Reasignar Técnico"` and identify/prevent picking the already assigned technician.
- Status history shows readable assignee names instead of raw user IDs.

## Scope

- Web assignment/reassignment modal title, current-assignee guard, active filter and readable history display.
- Mobile `AssignTechnicianSheet` `isActive: true` query, state reset, reassign title and current-assignee guard.
- Small API check/fix only if raw IDs are written in `ReportsService.reassign` history comments.

## Out of scope

- Accessible dialog semantics, reopen validation and inline priority table controls (`CUCSUR-UX-038` / `UX-026`, `UX-027`).
- Displaced-technician notification handoffs (`CUCSUR-API-030` / `UX-038`).

## Dependencies

- Depends on `CUCSUR-UX-022` integrating on `origin/main` before starting implementation.
- Android and iOS runtime verification require attached devices/emulators (record explicitly if blocked).

## Affected files

- Web: `apps/web/app/components/reports/ReportDetail.vue` and `apps/web/tests/e2e/`.
- Mobile: `apps/mobile/src/components/reports/assign-technician-sheet.tsx`, `apps/mobile/src/components/reports/report-details.tsx`, and `apps/mobile/tests/`.
- API (only if needed for readable history comments): `apps/api/src/modules/reports/reports.service.ts`.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web (+ API history check) | `fix/cucsur-ux-023-web-safe-reassignment` | Reassign title, exclude/mark current assignee, ensure `isActive: true`, readable reassignment history, Playwright test | `CUCSUR-UX-022` integrated |
| Mobile | `fix/cucsur-ux-023-mobile-safe-reassignment` | Filter `isActive: true`, reset sheet state on open/close, reassign title and current-assignee guard, unit test | Web slice integrated |

## Acceptance criteria

- [x] Given an inactive technician exists, when a Manager opens assign or reassign on web or mobile, then the inactive technician is not selectable. (Web Playwright + mobile helper test verified; Android/iOS device runtime pending.)
- [x] Given a Manager switches from report A to report B, when opening assign/reassign on report B, then no previous technician selection, comment or search filter remains. (Web Playwright + mobile `AssignTechnicianForm` remount keyed by `reportId` verified; device runtime pending.)
- [x] Given a report is already assigned to Tech A, when a Manager opens reassign, then the dialog title indicates reassignment and Tech A cannot be selected as the new assignee. (Web Playwright + mobile helper/sheet verified; API follow-up noted below.)
- [x] Given a reassignment completes, when viewing the report history, then current and new assignees are identified by name rather than raw IDs. (API verified via Jest.)

## Regression tests

- From root: `pnpm --filter reportes-backend test`, `pnpm --filter reportes-backend build`, `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`, `pnpm --filter reportes-web exec playwright test`, `pnpm --filter reportes-mobile exec tsc --noEmit`, and `git -c core.whitespace=cr-at-eol diff --check`.
- Manual Android and iOS checks per OS when devices are attached.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web (+ API history) | `fix/cucsur-ux-023-web-safe-reassignment` from `ae61f1e` | `pnpm --filter reportes-backend test`; `pnpm --filter reportes-backend build`; `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test`; `pnpm --filter reportes-web exec playwright test tests/e2e/service-description.spec.ts` | API Jest **13/13 suites, 111/111 passed** (history records readable names); `nest build` exit 0; `nuxt build` exit 0. Playwright full run had 17/18 passed (1 timeout in `service-description.spec.ts` on `context.close()` under 8-worker load); rerun of `service-description.spec.ts` passed **5/5 (5.9s)**. New `CUCSUR-UX-023` reassign test passed (2.4s). Live API run not executed. | PR #33 / `73bf850` |
| Mobile | `fix/cucsur-ux-023-mobile-safe-reassignment` from `73bf850` | `pnpm --filter reportes-mobile exec node --test tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`; `pnpm --filter reportes-mobile exec tsc --noEmit`; `cucsur-reviewer` | Unit tests **17/17 passed** (4 reassignment incl. >500 char case + 4 role-actions + 3 service-description + 6 registration); `tsc --noEmit` **exit 0**. `cucsur-reviewer` verdict: **Approved with notes** (added `reportId` to remount key and >500 char test). Follow-up note: API `ReportsService.reassign` does not yet reject same-technician reassignment server-side. Android/iOS device QA pending. | Pending maintainer push/PR/merge |

## Follow-up tasks

- After `CUCSUR-UX-023` integrates, `CUCSUR-UX-038` (`UX-026`, `UX-027`, manager controls) becomes unblocked.
