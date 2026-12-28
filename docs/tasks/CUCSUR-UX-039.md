# CUCSUR-UX-039 · Technician work: work-log accessibility, reopen visibility and active queue filters

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`) for Slice 1; mobile engineering (`cucsur-mobile`) for Slice 2; independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Active` — Web Slice 1 verified locally on `fix/cucsur-ux-039-web-technician-work` awaiting PR/merge; Mobile Slice 2 pending). Unblocked by `CUCSUR-UX-022` merged on `origin/main`.
- Priority and reason — P2 (`UX-028`, `UX-029`). Web `WorkLogModal` lacks label `for`, `maxlength`/counter, checkbox keyboard focus indicator, and save toast; mobile `AddWorkLogSheet` never resets state after save/close, rejects 1–4 char comments despite `CreateWorkLogDto` allowing 1–500, never clears errors on typing, and uses English `"manager"` copy; reopened jobs lack badges/callouts on both clients, and mobile `MOB-006` search lacks debounce and lists non-active statuses.

## Related audit findings

- [UX-028](../audits/CUCSUR-UX-015.md#session-09-evidence) (P2): Web `WorkLogModal` accessibility/counter/focus/toast gaps and mobile `AddWorkLogSheet` reset, validation mismatch (1–4 chars vs API 1–500), error-clear, and `"manager"` copy (`WEB-021`, `MOB-016`).
- [UX-029](../audits/CUCSUR-UX-015.md#session-09-evidence) (P2): Reopened jobs lack list badge and top detail reason callout (`WEB-008`, `WEB-021`, `MOB-006`, `MOB-016`), and `MOB-006` search lacks debounce while exposing all 8 statuses in `FilterDrawerBar`.

## Current behavior

At `8e00477`:
- On `WEB-021` (`ReportDetail.vue`), `WorkLogModal` lacks `<label for="workLogComment">`, `maxlength="500"` + counter, visible `focus-within` ring on the `requiresManagerAttention` `sr-only` checkbox, and confirmation toast on save.
- On `WEB-008`/`WEB-021`, reopened `IN_PROGRESS` reports show no `"Reabierto"` badge in lists and bury the reopen reason in the bottom history timeline.
- On `MOB-016` (`add-work-log-sheet.tsx`), the sheet keeps stale `comment`/`requiresManagerAttention`/`error` across close/reopen, rejects 1–4 char comments against API `CreateWorkLogDto` (1–500), never clears errors on typing, and displays `"Requiere atención del manager"`.
- On `MOB-006` (`(technician)/(tabs)/index.tsx`), search is un-debounced and `FilterDrawerBar` lists all 8 statuses despite querying `ASSIGNED,IN_PROGRESS,RESOLVED,APPROVED`.

## Expected behavior

- Web `WorkLogModal` adds `<label for="workLogComment">`, `maxlength="500"` + live counter, visible `focus-within` ring on `requiresManagerAttention`, resets state on `@close`, and shows a confirmation toast (highlighting manager notification when flagged).
- Mobile `AddWorkLogSheet` resets state on close/reopen, validates 1–500 chars matching `CreateWorkLogDto`, clears errors on typing, adds `maxLength={500}` + counter, and uses Spanish copy (`"Encargado"` / `"Servicios Generales"`).
- Reopened jobs display a clear reopen badge/callout when `statusHistory` contains a reopened transition on both clients.
- Mobile `MOB-006` debounces search (`useDebounce(search, 500)`) and filters `Estado` chips to active queue statuses (`APPROVED`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`).

## Scope

- **Slice 1 (Web):** `apps/web/app/components/reports/ReportDetail.vue` (`WorkLogModal` + top reopen-reason callout), `apps/web/app/pages/technician/index.vue` / `apps/web/app/components/reports/ReportCard.vue` (reopen badge if history/flag present), and Playwright E2E regression tests.
- **Slice 2 (Mobile):** `apps/mobile/src/components/reports/add-work-log-sheet.tsx`, `apps/mobile/src/app/(technician)/(tabs)/index.tsx`, `apps/mobile/src/components/reports/report-details.tsx` (top reopen-reason callout), `tsc --noEmit`, and unit tests.

## Out of scope

- Full app-wide dialog/landmark/reduced-motion sweep (`CUCSUR-DS-042`).
- Comprehensive report detail redesign beyond the reopen-reason callout (`CUCSUR-UX-036`).

## Dependencies

- [CUCSUR-UX-022](CUCSUR-UX-022.md) (web PR #31 `da6414e`, mobile PR #32 `ae61f1e`).

## Affected files

- `apps/web/app/utils/reopen.ts`
- `apps/web/app/types/reports.types.ts`
- `apps/web/app/components/reports/ReportDetail.vue`
- `apps/web/app/components/reports/ReportCard.vue`
- `apps/web/app/pages/technician/index.vue`
- `apps/web/tests/e2e/report-role-actions.spec.ts`
- `apps/mobile/src/components/reports/add-work-log-sheet.tsx`
- `apps/mobile/src/app/(technician)/(tabs)/index.tsx`
- `apps/mobile/src/components/reports/report-details.tsx`
- `docs/tasks/CUCSUR-UX-039.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-039-web-technician-work` | Accessible `WorkLogModal` (label `for`, `focus-within`, `maxlength`/counter, reset on `@close`, toast), top reopen-reason callout on `WEB-021`, Playwright E2E | None |
| Mobile | `fix/cucsur-ux-039-mobile-technician-work` | Resetting `AddWorkLogSheet` with 1–500 validation, error-clear, counter, Spanish copy; `MOB-006` debounced search + active-only statuses; top reopen-reason callout; `tsc --noEmit` + unit tests | Web slice merged |

## Acceptance criteria

- [x] Given Technician opens `WorkLogModal` on web, then `<label for>` associates the textarea, `/500` counter is visible, `requiresManagerAttention` shows keyboard focus (`has-[:focus-visible]` computed `2px solid` outline), and saving displays a toast (distinguishing manager notification).
- [ ] Given Technician submits a 1–4 char work log on mobile, then it matches API `CreateWorkLogDto` (1–500), clears errors on typing, resets on reopen, and uses Spanish copy.
- [x] Given a reopened `IN_PROGRESS` report has a reopen reason in history, then web shows a top reopen-reason callout on report detail (mobile pending Slice 2).
- [ ] Given Technician filters `MOB-006`, then search is debounced and `Estado` chips only list `APPROVED`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`.

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`.
- Mobile: `pnpm --filter reportes-mobile exec tsc --noEmit` and `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `fix/cucsur-ux-039-web-technician-work` (from `3ef0a99`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` (exit 0) + `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1` (30/30 passed, 44.5s) + `git -c core.whitespace=cr-at-eol diff --check apps/web` (clean) | `cucsur-reviewer`: **Approved with notes** (0 blocking). Applied fixes: gated `isReopened` on `Role.TECHNICIAN` in `ReportCard.vue`, switched checkbox ring to `has-[:focus-visible]:outline-2` (verified `2px solid` via `Tab`), cleared stale `workLogError` on typing, replaced undefined `btn--sm` with `btn--compact`, aligned copy (`"Atención prioritaria para Servicios Generales."`), added `aria-hidden="true"` on `ReportCard` icons, expanded E2E (whitespace, 1–4 char `"Ok."`, `Servicios` tab history badge, resolved negative case, exact selectors). Gaps: live `GET /reports/list` omits `statusHistory`/`isReopened` (badge renders defensively); `CreateWorkLogDto` lacks `@Transform(trim)`; live API check pending. | Pending PR |
| Mobile | Pending | `tsc --noEmit` + `node --test` | Pending | Pending |

## Follow-up tasks

- Optional API follow-ups noted by `cucsur-reviewer` on Slice 1:
  - Compute and return `isReopened` from `ReportsService.findAll()` (`GET /reports/list`) so `WEB-008` / `ReportCard.vue` badges appear against the live API, and confirm whether reopen context should persist or clear across `RESOLVED -> IN_PROGRESS -> ASSIGNED -> IN_PROGRESS`.
  - Add `@Transform(trim)` to `CreateWorkLogDto.comment` (`apps/api/src/modules/reports/dto/create-work-log.dto.ts`) to match `ReopenReportDto`.
  - Global light-mode `--color-danger` contrast remains tracked under `CUCSUR-DS-029` (`UX-036`).
- Remaining unblocked tasks after `CUCSUR-UX-039` include `CUCSUR-UX-035`, `CUCSUR-UX-036`, `CUCSUR-WEB-040`, and `CUCSUR-DS-042`.
