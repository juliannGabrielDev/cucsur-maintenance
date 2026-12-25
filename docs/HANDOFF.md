# Next session

CUCSUR-UX-023 (web + API history slice) · [Safe technician reassignment and active-staff filtering](tasks/CUCSUR-UX-023.md) on `fix/cucsur-ux-023-web-safe-reassignment` from `ae61f1e`. `CUCSUR-UX-021` (PR #29 `88ca841`, PR #30 `32db32b`) and `CUCSUR-UX-022` (PR #31 `da6414e`, PR #32 `ae61f1e`) are merged on `origin/main` (`UX-012` and `UX-018` stay open pending Android/iOS device QA). API tests (`111/111`), both builds, and Playwright reassign test passed; changes are local only (not pushed/merged). Maintainer owns push, PR and merge.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings. Hold the operational pilot. Native, live integration, accessibility and participant checks remain open. Keep A16, AUTH-009, OSS-014, OPS-007/012 and DEPS-010 separate.

## Fresh chat prompt

    Read AGENTS.md, check Git and verify whether fix/cucsur-ux-023-web-safe-reassignment is integrated on origin/main. Do not merge.
    If not integrated, preserve the branch and review any feedback. After integration, refresh main, record the web/API PR/SHA in docs/tasks/UX_REMEDIATION.md, and start only the mobile slice of CUCSUR-UX-023 per docs/tasks/CUCSUR-UX-023.md (isActive: true filter, state reset on open/close, reassign title and current-assignee guard). Update the board, project status and handoff. Do not publish fixes without approval.
