# Next session

CUCSUR-UX-024 (web slice) · [Prevent false zero KPIs and partial retries on home screens](tasks/CUCSUR-UX-024.md) on `fix/cucsur-ux-024-web-home-load-integrity` from `fe9e272`. `CUCSUR-UX-021` (PR #29 `88ca841`, PR #30 `32db32b`), `CUCSUR-UX-022` (PR #31 `da6414e`, PR #32 `ae61f1e`) and `CUCSUR-UX-023` (PR #33 `73bf850`, PR #34 `fe9e272`) are merged on `origin/main` (`UX-012`, `UX-018` and `UX-025` stay open pending Android/iOS device QA). Web build and Playwright (`7/7`) passed; changes are local only (not pushed/merged). Maintainer owns push, PR and merge.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings. Hold the operational pilot. Native, live integration, accessibility and participant checks remain open. Keep A16, AUTH-009, OSS-014, OPS-007/012 and DEPS-010 separate.

## Fresh chat prompt

    Read AGENTS.md, check Git and verify whether fix/cucsur-ux-024-web-home-load-integrity is integrated on origin/main. Do not merge.
    If not integrated, preserve the branch and review any feedback. After integration, refresh main, record the web PR/SHA in docs/tasks/UX_REMEDIATION.md, and start only the mobile slice of CUCSUR-UX-024 per docs/tasks/CUCSUR-UX-024.md (distinguish isError from empty queues with unified retry). Update the board, project status and handoff. Do not publish fixes without approval.
