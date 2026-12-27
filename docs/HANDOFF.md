# Next session

CUCSUR-UX-026 · [Administrative writes, error recovery and read-only mobile polish](tasks/CUCSUR-UX-026.md). `CUCSUR-MOB-018` is merged on `origin/main` (PR #50 `35a4731`). Slice 1 (Web) is verified locally on `fix/cucsur-ux-026-web-admin-writes` from `35a4731` (awaiting PR/merge). Slice 2 (Mobile: `MOB-020`–`MOB-022` `ErrorState` + retry, dark-mode icon theming, and deactivate confirmation) is next once Slice 1 merges. `CUCSUR-DS-029` remains deferred.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Done`: 1, `Ready`: 0, `Review`: 13, `Planned`: 13).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (after CUCSUR-UX-026 web slice merges). Start CUCSUR-UX-026 slice 2 on fix/cucsur-ux-026-mobile-admin-recovery following docs/tasks/CUCSUR-UX-026.md:
    add ErrorState + retry on load failures, theme dark-mode icons with colors.onSurface / colors.onSurfaceVariant, and add confirmation before deactivating a user on mobile MOB-020–MOB-022 (users.tsx, departments.tsx, users/[id].tsx, departments/[id].tsx).
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
