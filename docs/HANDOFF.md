# Next session

CUCSUR-UX-028 (web merged in PR #39 `e0b3b3d`; Toast E2E PR pending) · [Fix error recovery, offline feedback, and accessible toast alerts](tasks/CUCSUR-UX-028.md). Dedicated `/manager/access-codes` `Toast.vue` ARIA and manual-dismiss Playwright test is on `chore/cucsur-ux-028-web-toast-test` from `e0b3b3d` (`1/1 passed, 2.1s`).

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Ready`: 1, `Review`: 7, `Planned`: 19). `CUCSUR-UX-021`–`024`, `CUCSUR-WEB-025` (#37) and `CUCSUR-UX-027` (#38 `3532e64`) are merged on `origin/main` (`UX-012`, `UX-018`, `UX-025`, `UX-009`, `UX-017`, `UX-033` stay open pending Android/iOS device QA).

## Fresh chat prompt

    Read AGENTS.md and check Git. Verify whether chore/cucsur-ux-028-web-toast-test is integrated on origin/main. Do not merge.
    After integration, start the mobile slice of CUCSUR-UX-028 on fix/cucsur-ux-028-mobile-error-recovery: add +not-found.tsx, ErrorBoundary, Android destructive confirm styling in alert-component/index.android.tsx, and non-overwriting/retry-capable alert handling.
    Confirm whether to add @react-native-community/netinfo or leave native offline detection as a separate follow-up. Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
