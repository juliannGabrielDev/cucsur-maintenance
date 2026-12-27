# Next session

CUCSUR-UX-038 · [Manager controls: accessible modals, reopen validation and priority guards](tasks/CUCSUR-UX-038.md) (`Ready`, unblocked by `CUCSUR-UX-023`). `CUCSUR-UX-037` Web Slice 1 is merged on `origin/main` (PR #56 `4c3551b`); Mobile Slice 2 is verified locally on `fix/cucsur-ux-037-mobile-head-decisions` (awaiting PR/merge). `CUCSUR-DS-029` remains deferred.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Done`: 1, `Ready`: 1, `Review`: 16, `Planned`: 9).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (after CUCSUR-UX-037 mobile slice merges). Start CUCSUR-UX-038 slice 1 on fix/cucsur-ux-038-web-manager-controls following docs/tasks/CUCSUR-UX-038.md:
    make Manager assignment/reopen/decision modals keyboard-accessible with isolated error reset, load-error retry, reopen validation/counter, and toasts; fix duplicate inline priority IDs, aria-label, alert() -> toast, stats refresh on WEB-015, and lock #priority on terminal states on WEB-022; add Playwright E2E regression tests.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
