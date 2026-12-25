# Next session

CUCSUR-UX-024 (mobile slice) · [Prevent false zero KPIs and partial retries on home screens](tasks/CUCSUR-UX-024.md) on `fix/cucsur-ux-024-mobile-home-load-integrity` from `6b0d2b4`. Web PR #35 is merged on `origin/main` (`6b0d2b4`). Mobile `tsc --noEmit` (`0` errors) and unit tests (`17/17`) passed; changes are local only (not pushed/merged). Maintainer owns push, PR and merge.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`UX-012`, `UX-018`, `UX-025` and `UX-009` stay open pending Android/iOS device verification). Next eligible P1 tasks: `CUCSUR-WEB-025` (Technician history / `UX-017`), `CUCSUR-UX-027` (Profile saves / `UX-033`), `CUCSUR-UX-028` (Error recovery / `UX-035`). Hold the operational pilot. Native, live integration, accessibility and participant checks remain open. Keep A16, AUTH-009, OSS-014, OPS-007/012 and DEPS-010 separate.

## Fresh chat prompt

    Read AGENTS.md, check Git and verify whether fix/cucsur-ux-024-mobile-home-load-integrity is integrated on origin/main. Do not merge.
    If not integrated, preserve the branch and review any feedback. After integration, refresh main, record the mobile PR/SHA in docs/tasks/UX_REMEDIATION.md (keep UX-009 open if Android/iOS checks remain pending), prepare the next eligible P1 brief (e.g. CUCSUR-WEB-025), update the board/handoff, and start only its first slice if requested. Do not publish fixes without approval.
