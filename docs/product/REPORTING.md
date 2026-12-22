# Reporting specification

This document supersedes the original general product design for engineering work. It distinguishes source observations from proposed pilot behavior. Runtime validation is tracked in [status](../PROJECT_STATUS.md).

## People and access

| Role | Intended scope | Proposed mobile minimum |
| --- | --- | --- |
| Member | Own submissions | Create with evidence, follow status and read reasons |
| Department head | Review queue for every department headed | Switch department, approve or reject with reason |
| Technician | Assigned jobs and reports they create | Start, record work and resolve |
| Manager | General Services operations | Triage, assign, verify and close |

Web additionally owns access codes, department configuration, staff administration, statistics and spreadsheet operations. Confirm the mobile boundary with users before expanding it. Department membership and department leadership are separate relationships. Each department has at most one head and a head may oversee several departments.

The report list, statistics and detail use the same role scope. The technician specialty queue adds a read-only preview of approved, unassigned faults that match a current specialty. The preview shows dispatch information such as subject, location and category. Creator identity, description, history, work logs and evidence are reserved for full report access. Technicians receive full access to their current assignments and reports they created. A manager still assigns jobs, including faults visible in the specialty queue. Department filters narrow the scope, and a head can explicitly filter only departments they lead.

## Creation rules observed in the API

Evaluate in order, using the effective target department. See [ReportsService](../../apps/api/src/modules/reports/reports.service.ts).

1. A technician creates an approved report or self-assigns it immediately.
2. Without a target department, the report enters the approved queue at LOW priority. This branch precedes the service check.
3. A service request goes directly to the approved queue. Examples include drinking water and cleaning.
4. A fault such as a leak enters the approved queue when departmental approval is disabled. Otherwise it awaits approval with a deadline 24 elapsed hours after creation.

Priority alone does not bypass review. The [scheduled job](../../apps/api/src/modules/sla/sla.service.ts) approves expired pending reports on weekday hourly runs from 08:00 through 17:00 (`America/Mexico_City`, no holiday calendar for the pilot; see [pilot decisions](PILOT_DECISIONS.md#operational-policies-a18-confirmed)). A Friday deadline can therefore wait until Monday.

## Operational lifecycle

```mermaid
flowchart LR
  P[PENDING_APPROVAL] -->|Review or SLA| A[APPROVED]
  P --> R[REJECTED]
  A -->|Manager rejection| R
  A --> S[ASSIGNED] --> I[IN_PROGRESS] --> V[RESOLVED]
  V -->|Manager verifies| C[CLOSED]
  V -->|Manager gives reason| I
```

The diagram covers normal handoffs and review. The [controller](../../apps/api/src/modules/reports/reports.controller.ts) also exposes cancellation by member or manager, reassignment and priority changes by manager, and technician work logs. Verify ownership and allowed source states separately for each action. CANCELLED is a distinct state. Retain closed and cancelled reports for institutional audit. The operational API has no permanent delete route.

## Acceptance examples

- Given a head responsible for A and B, approving a pending fault in B records the actor and transition. Attempting the same in C leaves report and history unchanged.
- A service request reaches General Services without waiting for the scheduled job. A technician can record work and resolve it. The manager can return it with a reason or close it.
- An unrelated member cannot retrieve report details or evidence through a direct link. A reassigned technician loses access to the previous job unless another explicit rule grants it.

## Evidence handling

Fault forms can stage up to two JPEG, PNG or WebP images. Each input is capped at 3 MiB and decoded under a pixel limit. The API stores normalized WebP images. The uploader can attach each managed ID once within 24 hours. Report creation commits attachments and initial history together.

Evidence download requires an active account and current report access as the submitting member, a head of the report department, the assigned or creating technician, or a manager. The technician specialty queue grants report metadata access only. Evidence stays available to authorized viewers after closure or cancellation. See [the storage decision](../adr/002-private-report-evidence.md).

## Decisions still needed

See [pilot decisions](PILOT_DECISIONS.md) for confirmed A18 product/policy decisions (fault-only evidence, mobile onboarding UI, `America/Mexico_City` SLA without holidays, manager-only cancellation for `APPROVED`, unassigned-member `APPROVED`/`LOW` routing, final `REJECTED` state, and post-pilot deferral of requester confirmation and urgent incidents). Campus IT confirmation remains open for VM hosting, retention duration, backups, and production email transport (`SMTP` relay vs `Resend`, `APP_WEB_URL`, `SPF`/`DKIM`/`DMARC`).
