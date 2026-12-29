# Next session

Bun 1.5.0 tooling spike completed on `chore/bun-tooling-spike` (from `8fb8cc4`, PR #76 merged). `docs/tasks/CUCSUR-OSS-014.md` records clean-clone verification (kept open pending final Bun decision). All 24 non-deferred UX remediation tasks are merged on `origin/main` (`2 Done`, `24 Review`, `1 Planned` deferred: `CUCSUR-DS-029`).

See the Bun 1.5.0 benchmark in [PROJECT_STATUS.md](PROJECT_STATUS.md#bun-150-tooling-spike-chorebun-tooling-spike). Next options:
- Commit/PR this spike (safe `apps/api/tsconfig.json` `baseUrl` removal + docs) or revert `baseUrl` if deferring.
- Start `chore/nestjs-v12-upgrade` (NestJS v11 → v12 in `apps/api`).
- Address `CUCSUR-DS-029` (contrast tokens) or begin live/device verification across the 24 `Review` tasks.

## Fresh chat prompt

    Read AGENTS.md and check Git on main. Choose next step with the maintainer: NestJS v12 upgrade (chore/nestjs-v12-upgrade), fixing the 1 bun check web error (useWebPush.ts) / adopting bun check selectively, CUCSUR-DS-029 (contrast tokens), or live/device verification.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
