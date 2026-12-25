# CUCSUR-UX-024 · Prevent false zero KPIs and partial retries on home screens

## Status and ownership

- Owner and reviewer — Client engineering (web and mobile) with QA verification (`cucsur-reviewer` if needed).
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Active` — web slice).
- Priority and reason — P1 (`UX-009`). Rendering `0` KPIs or empty queues when API requests fail misleads users into thinking there is no pending work, and partial retries leave stale/failed sections broken.

## Related audit findings

- [UX-009](../audits/CUCSUR-UX-015.md#session-04-evidence) (P1): confirmed in Session 04.

## Current behavior

At `c58f362`:

- **Web (`/member`, `/head`, `/technician`):**
  - `stats` `useAsyncData` ignores `error` and `refresh`. Failed stats render `0` (or `undefined`).
  - `head/index.vue` ignores `error` and `refresh` from `useHeadedDepartments()`.
  - List `<ErrorState @retry="refresh" />` only refreshes the list, omitting stats and departments.
- **Mobile (`/(member)/(tabs)`, `/(head)/(tabs)`, `/(technician)/(tabs)`, manager faults/services, technician history):**
  - Failed loading mimics empty queues instead of surfacing an error state with retry.

## Expected behavior

- Failed stats never render as `0`; users see an accessible error state with retry.
- Failed department loading on Head home shows an error state with retry rather than looking empty.
- Clicking retry refreshes list, stats and (for Head) departments together.
- Mobile home and queue screens distinguish `isError` from empty results and provide retry covering both queries.

## Scope

- Web home pages (`member/index.vue`, `head/index.vue`, `technician/index.vue`) stats/department error states and unified `retryAll()`.
- Mobile home/queue error states and unified retry (second slice).
- Automated regression checks (web Playwright + mobile tests).

## Out of scope

- Manager home KPI definitions (`CUCSUR-PROD-016` / `CUCSUR-WEB-017` / `CUCSUR-MOB-018`).
- Separating Services vs Faults KPIs (`CUCSUR-UX-033` / `UX-010`, `UX-011`).

## Dependencies

- No task blockers. Start web slice from current `main` (`fe9e272`, after `CUCSUR-UX-023` PR #34).
- Android and iOS runtime verification require attached devices/emulators (record explicitly if blocked).

## Affected files

- Web: `apps/web/app/pages/member/index.vue`, `apps/web/app/pages/head/index.vue`, `apps/web/app/pages/technician/index.vue`, and `apps/web/tests/e2e/home-load-integrity.spec.ts`.
- Mobile (slice 2): `apps/mobile/src/app/(member)/(tabs)/index.tsx`, `apps/mobile/src/app/(head)/(tabs)/index.tsx`, `apps/mobile/src/app/(technician)/(tabs)/index.tsx`, manager queues and technician history.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-024-web-home-load-integrity` | Surface stats/department errors without fake `0`s, unify `retryAll()` across list/stats/departments, add Playwright test | `CUCSUR-UX-023` integrated |
| Mobile | `fix/cucsur-ux-024-mobile-home-load-integrity` | Distinguish `isError` from empty queues on mobile home/queues with unified retry and tests | Web slice integrated |

## Acceptance criteria

- [x] Given `/reports/faults/stats` (or `/reports/services/stats`) returns HTTP 500 on web `/member`, `/head`, or `/technician`, when the page loads, then no `0` KPI cards are rendered and an error state with retry is shown.
- [x] Given `/departments/my` returns HTTP 500 on web `/head`, when the page loads, then an error state with retry is shown.
- [x] Given stats and list (and departments for Head) fail initially, when the user clicks retry, then all failed queries are retried and recovered data renders.
- [x] Mobile home and queue screens show error + retry instead of empty state on failed requests. (Implemented and `tsc`-clean; Android/iOS device runtime pending.)

## Regression tests

- From root: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`, `pnpm --filter reportes-web exec playwright test`, `pnpm --filter reportes-mobile exec tsc --noEmit`, `git -c core.whitespace=cr-at-eol diff --check`.
- Manual Android/iOS checks when devices are attached.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `fix/cucsur-ux-024-web-home-load-integrity` from `fe9e272` | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts` | Build exit 0 (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1); Playwright **7/7 passed (7.6s)** including `CUCSUR-UX-024` across `/member`, `/head` (stats + `/departments/my` 500) and `/technician` recovering on single retry. Live API run not executed. | PR #35 / `6b0d2b4` |
| Mobile | `fix/cucsur-ux-024-mobile-home-load-integrity` from `6b0d2b4` | `pnpm --filter reportes-mobile exec tsc --noEmit`; `pnpm --filter reportes-mobile exec node --test tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs` | `tsc --noEmit` **exit 0** (0 diagnostics); unit tests **17/17 passed**. Android/iOS device runtime checks and live API run not executed on this Linux host. | Pending maintainer push/PR/merge |

## Follow-up tasks

- After `CUCSUR-UX-024` integrates, `CUCSUR-UX-033` (`UX-010`, `UX-011`, queue meaning) becomes unblocked.
