# Project context

CUCSur members need a traceable way to report faults and request routine services. Department heads review applicable faults. General Services coordinates technicians and verifies completion. Every handoff should make the current owner and next action visible.

The one-month objective is a demonstrable MVP and a justified server request. The first production target is CUCSur. Preserve a path to adoption elsewhere by isolating institutional configuration when it changes. Defer multi-tenancy and full mobile administration.

The pilot requires verified UdeG email and audit retention. See [pilot decisions](product/PILOT_DECISIONS.md) for the distinction between membership and role codes.

The web app is the complete operational surface. Mobile serves all four roles through a smaller set of frequent actions. Treat access rules as API responsibilities. The pilot starts without legacy production records.

Success means demonstrating both report types through closure, denying unrelated access, preserving history and reproducing installation and recovery on a clean environment. See [rules](product/REPORTING.md) and [release checks](testing/STRATEGY.md).
