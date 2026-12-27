# CUCSUR-MOB-018 · Mobile Manager home dashboard

## Status and ownership

- Owner and reviewer — Mobile engineering (`cucsur-mobile`); independent review via `cucsur-reviewer` for navigation and filter handoff.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` — verified locally on `feat/cucsur-mob-018-manager-home`; Android/iOS device QA pending).
- Priority and reason — P1 provisional (`UX-004`). On mobile, `apps/mobile/src/app/(manager)/(tabs)/index.tsx` currently renders only `"Hola"` with zero KPIs, zero API calls, and no direct path into daily manager actions.

## Related audit findings

- [UX-004](../audits/CUCSUR-UX-015.md#session-04-evidence) (P1 provisional, `MOB-007`): mobile Manager home renders only a static `"Hola"` heading.
- Product specification: [CUCSUR-PROD-016](CUCSUR-PROD-016.md) (approved via `/grill-me`).
- API dependency completed in [CUCSUR-WEB-017](CUCSUR-WEB-017.md) Slice 1 (PR #48 `48d40aa`): `GET /reports/faults/stats` and `GET /reports/services/stats` support optional `sede` and `period` (`7d`, `1m`, `6m`, `1y`).

## Current behavior

At `48d40aa`, `apps/mobile/src/app/(manager)/(tabs)/index.tsx` renders a `ScrollView` containing only `<StyledText variant="h1">Hola</StyledText>`. Managers must switch tabs manually to discover unassigned `APPROVED` reports or `RESOLVED` reports awaiting verification, and there is no failure/retry surface on home.

## Expected behavior

Managers opening the mobile Home tab see:
- Personalized greeting with their first name and a **`Todos / Fallas / Servicios`** scope selector (default `Todos`).
- **4 clickable primary KPI cards** matching `CUCSUR-PROD-016` (`Por asignar` → `APPROVED`, `En atención` → `ASSIGNED,IN_PROGRESS`, `Por verificar` → `RESOLVED`, `Pendientes de jefe` → `PENDING_APPROVAL`) navigating to the matching filtered `(manager)/(tabs)/faults` or `(manager)/(tabs)/services` tab.
- **Compact `"Requiere tu atención"` list** (up to **5** items in `APPROVED` unassigned or `RESOLVED` status, ordered by SLA overdue / priority / oldest first) opening `/(manager)/reports/[id]`.
- Pull-to-refresh (`Promise.allSettled`) and reusable `ErrorState` recovery on failed stats or list requests (never rendering false `"0"` KPIs or empty queues on error).

## Scope

- Mobile Manager Home screen (`apps/mobile/src/app/(manager)/(tabs)/index.tsx`).
- Pure helper(s) in `apps/mobile/src/utils/` (KPI aggregation, top-5 attention ranking, route param builder) with Node unit tests in `apps/mobile/tests/`.
- Minimal filter-param intake on `apps/mobile/src/app/(manager)/(tabs)/faults.tsx` and `services.tsx` if needed so KPI taps pre-filter the target tab cleanly.

## Out of scope

- Mobile user and department admin mutations (`MOB-020`–`MOB-022` remain unchanged/read-only during the pilot per `CUCSUR-PROD-016`).
- Web Manager dashboard (`CUCSUR-WEB-017`).
- Dedicated analytics subscreens.

## Dependencies

- [CUCSUR-PROD-016](CUCSUR-PROD-016.md) (`Done`, PR #46 `93d15e6`).
- `CUCSUR-WEB-017` API slice (`Done`, PR #48 `48d40aa`).
- Android and iOS physical device/emulator runtime QA remains a release gate before closing `UX-004`.

## Affected files

- `apps/mobile/src/app/(manager)/(tabs)/index.tsx`
- `apps/mobile/src/app/(manager)/(tabs)/faults.tsx` & `services.tsx` (query-param pre-filter intake if needed)
- `apps/mobile/src/hooks/use-reports.ts` (stats query hooks with optional `sede`/`period` if needed)
- `apps/mobile/src/utils/manager-home.ts` (pure helpers)
- `apps/mobile/tests/manager-home.test.mjs` (unit tests)
- `docs/tasks/CUCSUR-MOB-018.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Mobile | `feat/cucsur-mob-018-manager-home` | Manager home KPIs, `Todos/Fallas/Servicios` scope, top-5 `"Requiere tu atención"` list, filtered tab navigation, pull-to-refresh, `ErrorState`, and unit tests | `CUCSUR-WEB-017` API slice merged (`48d40aa`) |

## Acceptance criteria

- [x] Given a Manager opens the mobile Home tab, when stats and reports load, then `Todos` is active by default, all 4 KPIs reflect real API counts, and `"Requiere tu atención"` renders at most 5 `APPROVED` (unassigned) or `RESOLVED` items ranked by urgency/age.
- [x] Given a Manager taps any KPI card, then the app navigates to the matching `Fallas` or `Servicios` tab filtered by the corresponding status.
- [x] Given stats or list requests fail, then `ErrorState` with retry is shown instead of false `"0"` KPIs or an empty queue, and pull-to-refresh retries all queries via `Promise.allSettled`.

## Regression tests

- `pnpm --filter reportes-mobile exec tsc --noEmit` (zero diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` (all suites passing, including new `tests/manager-home.test.mjs`).
- Device QA (pending until Android/iOS runtime run): verify light/dark themes, KPI tap navigation, pull-to-refresh, and offline/500 recovery.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Mobile | `334d1f2` (`feat/cucsur-mob-018-manager-home`) | `pnpm --filter reportes-mobile exec tsc --noEmit` & `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` | `tsc --noEmit` exit 0 (0 diagnostics); **32/32 tests passed** (including 5 new suites in `tests/manager-home.test.mjs`). Android/iOS device runtime QA remains open before closing `UX-004`. | Pending PR |

## Follow-up tasks

- Successor brief prepared: [CUCSUR-UX-026](CUCSUR-UX-026.md) (`Ready`, not started — unblocked by the `CUCSUR-PROD-016` mobile pilot boundary).
