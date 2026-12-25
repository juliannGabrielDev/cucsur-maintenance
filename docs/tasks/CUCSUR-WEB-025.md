# CUCSUR-WEB-025 · Fix technician history pagination and historical status filtering

## Status and ownership

- Owner and reviewer — Client engineering (web and mobile) with independent review (`cucsur-reviewer`).
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Active` — web + mobile combined slice).
- Priority and reason — P1 (`UX-017`). Unresolved `<BasePagination>` breaks page 2+ navigation on web technician history, non-historical statuses leak into the filter dropdown/query, and mobile history lacks debounced search, historical status filtering and filtered-zero empty copy.

## Related audit findings

- [UX-017](../audits/CUCSUR-UX-015.md#session-06-evidence) (P1): confirmed in Sessions 06 and 09.

## Current behavior

At `c58f362`:

- **Web (`WEB-014` / `apps/web/app/pages/technician/history.vue`):**
  - Renders unresolved `<BasePagination>` tag instead of `<Pagination>`, blocking pagination.
  - Exposes all statuses (including `PENDING_APPROVAL`, `IN_PROGRESS`, etc.) in the `Estado` filter dropdown and allows non-historical `?status=` query parameters to leak through.
- **Mobile (`MOB-011` / `apps/mobile/src/app/(technician)/(tabs)/history.tsx`):**
  - Sends un-debounced `search` queries on every keystroke.
  - Has no historical-only status filter (`CLOSED`, `CANCELLED`).
  - Shows generic `"Sin historial"` copy even when a search or filter returns zero results.

## Expected behavior

- Web `/technician/history` renders working `<Pagination>` controls to reach page 2+ while preserving active filters.
- Web `Estado` filter only lists `CLOSED` and `CANCELLED`, and ignores non-historical `?status=` query values by falling back to `'CLOSED,CANCELLED'`.
- Mobile technician history debounces search (500 ms), offers a `FilterDrawerBar` scoped to `CLOSED` / `CANCELLED`, and shows filtered-zero copy when search or status filters are active.

## Scope

- Web `/technician/history` pagination component and historical-only status filter guard.
- Mobile `/(technician)/(tabs)/history.tsx` debounced search, historical status `FilterDrawerBar` and filtered-zero empty copy.
- Automated Playwright check for web pagination + status filtering.

## Out of scope

- Narrow-screen column filter drawers across other list pages (`CUCSUR-UX-035` / `UX-019`).
- Manager archive scope decisions.

## Dependencies

- No task blockers. Branch `fix/cucsur-web-025-technician-history` created from `3b65b33` (after `CUCSUR-UX-024` PR #36).

## Affected files

- Web: `apps/web/app/pages/technician/history.vue` and `apps/web/tests/e2e/report-role-actions.spec.ts`.
- Mobile: `apps/mobile/src/app/(technician)/(tabs)/history.tsx`.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web + Mobile | `fix/cucsur-web-025-technician-history` | Fix `<Pagination>` and historical status filtering on web; add debounced search, historical status `FilterDrawerBar` and filtered-zero copy on mobile; add Playwright check and run `cucsur-reviewer` | `CUCSUR-UX-024` integrated |

## Acceptance criteria

- [x] Given a Technician opens `/technician/history` with `lastPage > 1`, when using the pagination controls, then page 2 loads and active filters are preserved. (Web Playwright verified.)
- [x] Given a Technician opens the `Estado` filter on `/technician/history` (or passes `?status=IN_PROGRESS`), when inspecting available options and the API query, then only `CLOSED` and `CANCELLED` are offered and non-historical query values fall back to `'CLOSED,CANCELLED'`. (Web Playwright verified.)
- [x] Given a Technician searches or filters by `CLOSED`/`CANCELLED` on mobile history, when zero results match, then filtered-zero copy is shown instead of `"Sin historial"`. (Mobile implemented and `tsc`-clean; Android/iOS device runtime pending.)

## Regression tests

- From root: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`, `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`, `pnpm --filter reportes-mobile exec tsc --noEmit`, mobile unit tests, `git -c core.whitespace=cr-at-eol diff --check`.
- Independent review via `cucsur-reviewer`.
- Manual Android/iOS checks when devices are attached.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web + Mobile | `fix/cucsur-web-025-technician-history` from `3b65b33` | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`; `pnpm --filter reportes-mobile exec tsc --noEmit`; `node --test` (17 mobile tests); `cucsur-reviewer` | Web build exit 0; Playwright **8/8 passed (10.2s)** incl. `CUCSUR-WEB-025` (page 2, `?status=IN_PROGRESS` fallback, `Estado` dropdown excludes `En Progreso`/`Pendiente`); mobile `tsc --noEmit` **exit 0**; mobile unit tests **17/17 passed**. `cucsur-reviewer`: **Approved with notes** (non-blocking: stale `?status=` in URL until next change, transient mobile refetch on search reset from page 2+). Android/iOS device QA and live API run pending. | Pending maintainer push/PR/merge |

## Follow-up tasks

- After `CUCSUR-WEB-025` integrates, `CUCSUR-UX-035` (`UX-019`, list controls) and the remaining P1 tasks (`CUCSUR-UX-027` profile saves, `CUCSUR-UX-028` error recovery) are next.
