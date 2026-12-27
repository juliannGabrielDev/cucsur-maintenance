# Next session

CUCSUR-WEB-017 (API stats filters slice first, then web `/manager` dashboard) · [Manager dashboard and stats filters](tasks/CUCSUR-WEB-017.md) (`Ready`, unblocked by [CUCSUR-PROD-016](tasks/CUCSUR-PROD-016.md) approved via `/grill-me`) from `main` at `38f68aa`. `CUCSUR-WEB-041` PR #45 (`38f68aa`) is merged on `origin/main`. `CUCSUR-DS-029` remains deferred.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Done`: 1, `Ready`: 1, `Review`: 10, `Planned`: 15).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (38f68aa+). Start CUCSUR-WEB-017 slice 1 on feat/cucsur-web-017-stats-filters following docs/tasks/CUCSUR-WEB-017.md and docs/tasks/CUCSUR-PROD-016.md:
    extend GET /reports/faults/stats and GET /reports/services/stats to accept optional sede and period (7d, 1m, 6m, 1y) matching GET /reports/list filtering, with unit tests and build verification.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
