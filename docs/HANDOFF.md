# Next session

CUCSUR-AUTH-045 · [Password recovery](tasks/CUCSUR-AUTH-045.md) (`Review` — PR #79 merged at `63adb3d`; hardening follow-up with per-email 60s cooldown, UI countdown, `TRUST_PROXY`, required `https://` `APP_WEB_URL`, and daily cleanup cron on `fix/cucsur-auth-045-security-hardening`).

Recommended next task: **`CUCSUR-AUTH-047`** · [Short-lived access tokens & rotated refresh tokens](tasks/CUCSUR-AUTH-047.md) (`Ready` — brief prepared, not started), followed by **`CUCSUR-MOB-046`** · [Optional biometric unlock](tasks/CUCSUR-MOB-046.md) (`Ready`). Also queued for technical defense: `CUCSUR-API-048` (`RateLimitStore` interface + multi-instance test).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (after fix/cucsur-auth-045-security-hardening merges). Implement Slice 1 of docs/tasks/CUCSUR-AUTH-047.md (API + DB: refresh_tokens table, 15m access + 30d rotated refresh tokens, reuse detection, logout, unit & E2E tests) on feat/cucsur-auth-047-refresh-tokens.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
