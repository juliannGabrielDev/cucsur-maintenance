# Next session

CUCSUR-UX-032 · [Web navigation, empty-state shortcuts and return route](tasks/CUCSUR-UX-032.md) (`Ready`, unblocked by `CUCSUR-UX-028`). `CUCSUR-UX-026` Slice 1 (Web) is merged on `origin/main` (PR #51 `e0de92b`) and Slice 2 (Mobile) is verified locally on `fix/cucsur-ux-026-mobile-admin-recovery` from `e0de92b` (awaiting PR/merge). `CUCSUR-DS-029` remains deferred.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Done`: 1, `Ready`: 1, `Review`: 13, `Planned`: 12).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (after CUCSUR-UX-026 mobile slice merges). Start CUCSUR-UX-032 on fix/cucsur-ux-032-web-navigation following docs/tasks/CUCSUR-UX-032.md:
    fix /member empty-state service CTA (/member/reports/new-service), safe internal redirect return route in auth.global.ts + login.vue, AppNavbar mobile drawer aria-expanded/focus trap/Escape/route dismissal/focus return, dead # footer links, and Playwright E2E regression tests.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
