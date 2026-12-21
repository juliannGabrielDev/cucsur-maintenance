# CUCSUR-AUDIT-011 · Pilot readiness review

**Question** Can CUCSur demonstrate both report types with the intended permissions, evidence handling and audit trail? Produce a prioritized assessment. Limit edits to review documentation, the task queue and the handoff.

## Sources

Compare [reporting rules](../product/REPORTING.md), [pilot decisions](../product/PILOT_DECISIONS.md), [security requirements](../SECURITY.md) and [test strategy](../testing/STRATEGY.md) with the current API, web and mobile code and existing tests. Treat proposed requester confirmation and emergency handling separately from accepted requirements. Mobile has a smaller scope than web.

## Review sequence

1. Map member, department head, technician and manager actions across registration, public and private membership, role invitations, fault approval, service routing, assignment, resolution, reopening and closure. Include cancellation, deadlines and history retention.
2. Review documented controls and existing test evidence for identity verification, role and department boundaries, reassignment, uploads, downloads, exports, notifications, configuration and dependency maintenance. Link missing permission coverage to CUCSUR-SEC-002.
3. Run applicable existing checks locally. Use synthetic data and disposable services only. Record gaps when a device, service or environment is unavailable. Keep production and external systems out of scope.

## Deliverable

Write docs/audits/CUCSUR-AUDIT-011.md. Include the revision and local changes considered, commands and results, and a matrix with expected outcome, API, web, mobile, evidence and verdict. Use verified, partial, missing, unverified or out of scope. Distinguish code inspection from runtime checks.

Give each finding a stable ID, affected role, expected and observed behavior, file or test reference, impact, priority, suggested owner and regression criterion. Separate pilot blockers from later improvements. Keep secrets, personal data and sensitive operational details out of public documentation.

Finish with a pilot recommendation, unresolved decisions and the first follow-up task. Link the report from the queue. If interrupted, record the last completed row and the next check in the handoff. Do not mark missing evidence as a pass.
