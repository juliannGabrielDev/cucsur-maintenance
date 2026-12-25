# Next session

CUCSUR-UX-028 (web slice ready locally) · [Fix error recovery, offline feedback, and accessible toast alerts](tasks/CUCSUR-UX-028.md) on `fix/cucsur-ux-028-web-error-recovery` from `3532e64`. The floating navbar animates network status. After the web build, `pnpm --filter reportes-web exec playwright test -g CUCSUR-UX-028 --workers=1` passed the regression and a temporary 320px frame sampling check (removed after verification). [Web checks](tasks/CUCSUR-UX-028.md) passed; changes are local only. Maintainer owns push, PR and merge.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Ready`: 1, `Review`: 7, `Planned`: 19). `CUCSUR-UX-021`–`024`, `CUCSUR-WEB-025` (#37) and `CUCSUR-UX-027` (#38 `3532e64`) are merged on `origin/main` (`UX-012`, `UX-018`, `UX-025`, `UX-009`, `UX-017`, `UX-033` stay open pending Android/iOS device QA).

## Fresh chat prompt

    Read AGENTS.md and check Git. Verify whether fix/cucsur-ux-028-web-error-recovery is integrated on origin/main. Do not merge.
    After integration, start the mobile slice of CUCSUR-UX-028 on fix/cucsur-ux-028-mobile-error-recovery: add +not-found.tsx, ErrorBoundary, Android destructive confirm styling in alert-component/index.android.tsx, and non-overwriting/retry-capable alert handling.
    Confirm whether to add @react-native-community/netinfo or leave native offline detection as a separate follow-up. Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
