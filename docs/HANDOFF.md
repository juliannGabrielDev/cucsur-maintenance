# Next session

CUCSUR-AUTH-047 · [Short-lived access tokens & rotated refresh tokens](tasks/CUCSUR-AUTH-047.md) (`Active` — Slice 1 API + DB implemented and verified locally on `feat/cucsur-auth-047-refresh-tokens` from `5d369b4`; awaiting PR/merge before Slice 2).

Preceding context: `CUCSUR-AUTH-045` hardening PR #80 merged into `main` at `5d369b4`. Queued after `CUCSUR-AUTH-047`: `CUCSUR-MOB-046` (optional biometric unlock) and `CUCSUR-API-048` (`RateLimitStore` interface + multi-instance test).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (after feat/cucsur-auth-047-refresh-tokens merges). Implement Slice 2 of docs/tasks/CUCSUR-AUTH-047.md using HttpOnly cookie refreshToken (Path=/api/auth in apps/api + credentials: 'include' and single-flight refresh interceptor in apps/web, keeping JSON/body fallback for Mobile) plus Playwright test on feat/cucsur-auth-047-web-refresh.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
