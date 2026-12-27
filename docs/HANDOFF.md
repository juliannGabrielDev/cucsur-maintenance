# Next session

CUCSUR-UX-026 · [Administrative writes, error recovery and read-only mobile polish](tasks/CUCSUR-UX-026.md) (`Ready`, unblocked by the `CUCSUR-PROD-016` mobile pilot boundary). `CUCSUR-WEB-017` is merged on `origin/main` (API PR #48 `48d40aa`, Web PR #49 `334d1f2`). `CUCSUR-MOB-018` is verified locally on `feat/cucsur-mob-018-manager-home` from `334d1f2` (awaiting PR/merge). `CUCSUR-DS-029` remains deferred.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Done`: 1, `Ready`: 1, `Review`: 12, `Planned`: 13).

## Fresh chat prompt

    Read AGENTS.md, apps/web/DESIGN.md and check Git on main (after CUCSUR-MOB-018 merges). Start CUCSUR-UX-026 slice 1 on fix/cucsur-ux-026-web-admin-writes following docs/tasks/CUCSUR-UX-026.md:
    fix web DepartmentDetail, UserDetail and /manager/access-codes mutation error retention, private-code validation, Head query gating, fault-only approval copy, stats refresh after code delete, clipboard try/catch, and Playwright E2E regression tests.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
