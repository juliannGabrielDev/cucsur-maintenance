# Next session

CUCSUR-WEB-017 · [Manager dashboard and stats filters](tasks/CUCSUR-WEB-017.md) (Slice 1 API stats filters ready locally on `feat/cucsur-web-017-stats-filters` from `main` at `7c9a4f0`; Slice 2 web `/manager` dashboard next after Slice 1 merges). `CUCSUR-PROD-016` PR #46 (`93d15e6`) and web Soft Neo-Brutalism `DESIGN.md` PR #47 (`7c9a4f0`) are merged on `origin/main`. `CUCSUR-DS-029` remains deferred.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Done`: 1, `Ready`: 0, `Review`: 11, `Planned`: 15).

## Fresh chat prompt

    Read AGENTS.md, apps/web/DESIGN.md and check Git on main (after CUCSUR-WEB-017 API slice merges). Start CUCSUR-WEB-017 slice 2 on feat/cucsur-web-017-manager-dashboard following docs/tasks/CUCSUR-WEB-017.md, docs/tasks/CUCSUR-PROD-016.md and Soft Neo-Brutalism rules in apps/web/DESIGN.md:
    replace static apps/web/app/pages/manager/index.vue with the approved Manager dashboard (Todos/Fallas/Servicios switcher, labeled Sede/Periodo filters in normal flow, 4 clickable KPIs preserving active filters, SLA + avg resolution time secondary metrics, "Requiere tu atención" top-5 list, quick actions, ErrorState retry, and Playwright E2E).
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
