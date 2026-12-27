# CUCSUR-UX-033 · Queue meaning: service KPIs and technician specialty previews

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`) for Slice 1; mobile engineering (`cucsur-mobile`) for Slice 2; independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review`: Web PR #54 `a065ecd` and Mobile PR #55 `abe3309` merged on `origin/main`; live/device QA open).
- Priority and reason — P2 (`UX-010`, `UX-011`). Member and Technician KPI cards stay fault-only when switching to the `Servicios` tab on both clients, and Technician home mixes unassigned `APPROVED` specialty previews into assigned tasks without distinguishing them.

## Related audit findings

- [UX-010](../audits/CUCSUR-UX-015.md#session-04-evidence) (P2): Member (`WEB-006`, `MOB-004`) and Technician (`WEB-008`, `MOB-006`) call `/reports/faults/stats` only, so switching to the `Servicios` tab leaves fault KPIs on screen.
- [UX-011](../audits/CUCSUR-UX-015.md#session-04-evidence) (P2): Technician (`WEB-008`, `MOB-006`) mixes unassigned `APPROVED` specialty previews inline with assigned tasks without a preview badge/label.

## Current behavior

At `fbd4019`:
- Switching to `Servicios` on `/member`, `/technician`, `(member)/(tabs)/index.tsx`, and `(technician)/(tabs)/index.tsx` updates the list but never switches KPI stats to `/reports/services/stats`.
- Technician lists display unassigned `APPROVED` specialty previews under assigned tasks with no visual distinction (`"Vista previa"`).
- Mobile Technician `MOB-006` also exposes `Impacto` chips on `Servicios`, and Member `MOB-004` has a missing accent (`"Aquí esta tu resumen."`).

## Expected behavior

- Selecting `Fallas` shows fault KPIs (`/reports/faults/stats`); selecting `Servicios` fetches and shows service KPIs (`/reports/services/stats`) with independent loading/error/retry handling.
- Unassigned `APPROVED` reports visible to a Technician are clearly badged/labeled as specialty previews (e.g., `"Vista previa · Sin asignar"` / `"Por asignar"`) so they are not confused with assigned tasks.
- Mobile `MOB-006` hides `Impacto` filter chips on `Servicios`, and `MOB-004` fixes `"Aquí está tu resumen."`.

## Scope

- **Slice 1 (Web):** `apps/web/app/pages/member/index.vue`, `apps/web/app/pages/technician/index.vue`, `apps/web/app/components/reports/ReportCard.vue`, and Playwright E2E regression tests.
- **Slice 2 (Mobile):** `apps/mobile/src/app/(member)/(tabs)/index.tsx`, `apps/mobile/src/app/(technician)/(tabs)/index.tsx`, `apps/mobile/src/components/reports/report-card.tsx`, `tsc --noEmit`, and unit tests.

## Out of scope

- Reopened job badges and reopen-reason callouts (`CUCSUR-UX-039`).
- Narrow web filter drawers and pagination ARIA (`CUCSUR-UX-035`).

## Dependencies

- [CUCSUR-UX-024](CUCSUR-UX-024.md) (web PR #35 `6b0d2b4`, mobile PR #36 `3b65b33`).

## Affected files

- `apps/web/app/pages/member/index.vue`
- `apps/web/app/pages/technician/index.vue`
- `apps/web/app/components/reports/ReportCard.vue`
- `apps/web/tests/e2e/report-role-actions.spec.ts`
- `apps/mobile/src/app/(member)/(tabs)/index.tsx`
- `apps/mobile/src/app/(technician)/(tabs)/index.tsx`
- `apps/mobile/src/components/reports/report-card.tsx`
- `apps/mobile/src/utils/queue-meaning.ts`
- `apps/mobile/tests/queue-meaning.test.mjs`
- `docs/tasks/CUCSUR-UX-033.md`, `docs/tasks/CUCSUR-UX-037.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-033-web-queue-meaning` | Switch Member/Technician KPIs to `/reports/services/stats` on `Servicios`, badge unassigned `APPROVED` specialty previews on Technician, and add Playwright E2E | None |
| Mobile | `fix/cucsur-ux-033-mobile-queue-meaning` | Switch Member/Technician mobile KPIs on `Servicios`, badge unassigned `APPROVED` previews, hide `Impacto` on `Servicios`, fix accent typo | Web slice merged |

## Acceptance criteria

- [ ] Given Member or Technician switches to `Servicios` on web or mobile, then KPI cards reflect `/reports/services/stats` instead of fault totals, and error/retry handles the active stats endpoint. (Web PR #54 `a065ecd` and mobile PR #55 `abe3309` merged; live/device QA pending.)
- [ ] Given a Technician sees an unassigned `APPROVED` specialty preview on web or mobile, then it displays a clear `"Vista previa"` badge distinguishing it from assigned work. (Web PR #54 `a065ecd` and mobile PR #55 `abe3309` merged; live/device QA pending.)
- [ ] Given mobile Technician switches to `Servicios`, then `Impacto` filter chips are hidden. (Mobile PR #55 `abe3309` merged; device QA pending.)

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test`.
- Mobile: `pnpm --filter reportes-mobile exec tsc --noEmit` and `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `fbd4019` (`fix/cucsur-ux-033-web-queue-meaning`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test --workers=1` | Build exit 0 (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1). Playwright **35/35 passed (32.2s)** after addressing `cucsur-reviewer` findings: excluded self-created unassigned `APPROVED` reports (`createdById !== authStore.user?.id`), added `dedupe: 'cancel'` to tab-scoped stats `useAsyncData`, removed non-reactive Pinia destructuring in `ReportCard.vue`, restored hover tint (`hover:bg-brutalist-yellow/20`) and consistent `.tag` `Chip` sizing, and expanded E2E coverage (client-side 500/retry for both roles, SSR `?type=SERVICE_REQUEST`, self-created negative assertions, mobile `Servicios` cards). Live API check pending. | PR #54 / `a065ecd` |
| Mobile | `a065ecd` (`fix/cucsur-ux-033-mobile-queue-meaning`) | `pnpm --filter reportes-mobile exec tsc --noEmit`; `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` | `tsc --noEmit` exit 0 (0 diagnostics); `node --test` **35/35 passed** (incl. 3 new tests in `tests/queue-meaning.test.mjs`). Switched Member/Technician KPIs to `useServicesStats` with `enabled` gating per tab, added `utils/queue-meaning.ts` + `Vista previa · Sin asignar` `Tag` in `report-card.tsx` (excluding self-created unassigned `APPROVED` reports and non-Technician roles), hid `Impacto` chips and active filter on Technician `Servicios`, updated Technician subtitle, and fixed `"Aquí está tu resumen."`. Android/iOS device QA pending. | PR #55 / `abe3309` |

## Follow-up tasks

- Successor brief [CUCSUR-UX-037](CUCSUR-UX-037.md) is active (`Review`, Web Slice 1 ready locally).
