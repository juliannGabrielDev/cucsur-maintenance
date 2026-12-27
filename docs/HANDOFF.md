# Next session

CUCSUR-MOB-018 · [Mobile Manager home dashboard](tasks/CUCSUR-MOB-018.md) (`Ready`, unblocked by `CUCSUR-PROD-016` PR #46 `93d15e6` and `CUCSUR-WEB-017` API slice PR #48 `48d40aa`). `CUCSUR-WEB-017` Slice 2 (web `/manager` dashboard) is verified locally on `feat/cucsur-web-017-manager-dashboard` from `48d40aa` (awaiting PR/merge). `CUCSUR-DS-029` remains deferred.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Done`: 1, `Ready`: 1, `Review`: 11, `Planned`: 14).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (after CUCSUR-WEB-017 web PR merges). Start CUCSUR-MOB-018 on feat/cucsur-mob-018-manager-home following docs/tasks/CUCSUR-MOB-018.md and docs/tasks/CUCSUR-PROD-016.md:
    replace the greeting-only apps/mobile/src/app/(manager)/(tabs)/index.tsx with the approved mobile Manager home (Todos/Fallas/Servicios scope, 4 clickable KPIs navigating to filtered Fallas/Servicios tabs, top-5 "Requiere tu atención" list, pull-to-refresh, ErrorState recovery, unit tests and tsc --noEmit verification).
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
