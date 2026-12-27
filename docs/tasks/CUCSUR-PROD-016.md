# CUCSUR-PROD-016 · Manager home definition

## Status and ownership

- Owner and reviewer — Product / maintainer (approved via `/grill-me`).
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Done` — decisions confirmed; unblocks `CUCSUR-WEB-017` and `CUCSUR-MOB-018`).
- Priority and reason — Definition task enabling P1 remediation for [UX-003](../audits/CUCSUR-UX-015.md#session-04-evidence) (`WEB-009`) and [UX-004](../audits/CUCSUR-UX-015.md#session-04-evidence) (`MOB-007`).

## Related audit findings

- `UX-003` (P1, `WEB-009`): web `/manager` shows 4 hardcoded `"0"` KPIs, unwired/unlabeled Sedes/Periodo controls, and 0 API calls.
- `UX-004` (P1 provisional, `MOB-007`): mobile Manager home tab renders only `"Hola"`.
- Open inventory question #8 (`MOB-020`–`MOB-022`): mobile user/department admin scope boundary.

## Approved decisions (`/grill-me`)

### 1. KPI definitions and default scope

- Default scope combines **`FAULT` + `SERVICE_REQUEST`**, with a **`Todos / Fallas / Servicios`** selector.
- **4 primary actionable KPIs** (each card links directly to the matching filtered queue):
  1. **Por asignar** → `status = APPROVED` (count from `byStatus.APPROVED ?? 0`).
  2. **En atención** → `status IN (ASSIGNED, IN_PROGRESS)` (existing `inAttention`).
  3. **Por verificar** → `status = RESOLVED` (count from `byStatus.RESOLVED ?? 0`).
  4. **Pendientes de jefe** → `status = PENDING_APPROVAL` (existing `pendingApproval`).
- **2 secondary metrics**:
  - **Escalados por SLA** → existing `escalated` (`slaDeadline < now` on non-terminal reports).
  - **Tiempo promedio de resolución** → existing `avgResolutionTime` (milliseconds; scoped to the selected `period`, or last 30 days when no period filter is set).
- **Load integrity invariant:** if stats or the attention queue fail to load, show `ErrorState` with retry — never render false `"0"` KPIs or an empty queue.

### 2. Filters and API contract

- Extend existing `GET /reports/faults/stats` and `GET /reports/services/stats` (no new summary endpoint required) to accept optional `sede` and `period` (`7d`, `1m`, `6m`, `1y`; omitted = all time), reusing the same `resolvePeriod` / `createdAt` and `sede` filtering logic as `GET /reports/list` so KPI counts strictly match the linked filtered queues.
- When `Todos` is selected, clients query both endpoints in parallel and sum counts (`avgResolutionTime` weighted by resolved count or recalculated from total count; note exact denominator in implementation tests).
- Clicking any KPI navigates to the filtered queue preserving active `sede`, `period`, and `status`.

### 3. Web Manager home (`CUCSUR-WEB-017`)

- Greeting + `Todos / Fallas / Servicios` selector + labeled `Sede` and `Periodo` controls.
- 4 clickable primary KPIs + 2 secondary metrics (`Escalados por SLA`, `Tiempo promedio de resolución`).
- Compact **"Requiere tu atención"** list showing up to **5** reports in `APPROVED` (unassigned) or `RESOLVED` status, ordered by oldest/highest urgency first.
- Quick-action shortcuts to **Fallas**, **Servicios**, and **Nuevo reporte**.

### 4. Mobile Manager home (`CUCSUR-MOB-018`) and admin boundary

- Same 4 clickable primary KPIs navigating to the filtered `Fallas` / `Servicios` tabs.
- Compact **"Requiere tu atención"** list (up to **5** items) with pull-to-refresh and `ErrorState` recovery.
- **Pilot boundary (`MOB-020`–`MOB-022`):** Keep mobile user and department administration unchanged/read-only during the pilot. Full configuration (users, departments, access codes, exports) remains on web per [reporting rules](../product/REPORTING.md).

## Out of scope

- Implementation code (delivered by `CUCSUR-WEB-017` and `CUCSUR-MOB-018`).
- Dedicated `/manager/stats/*` analytics subroutes (separate post-pilot evaluation).

## Follow-up tasks

- [CUCSUR-WEB-017](CUCSUR-WEB-017.md) (`Ready`): API stats `sede`/`period` filters + web `/manager` dashboard.
- `CUCSUR-MOB-018` (`Ready` after `CUCSUR-WEB-017` API slice): mobile Manager home (`MOB-007`).
