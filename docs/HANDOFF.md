# Next session

CUCSUR-AUTH-047 · [Short-lived access tokens & rotated refresh tokens](tasks/CUCSUR-AUTH-047.md) (`Active` — Slice 1 merged in PR #81 at `837b915`; Slice 2 API `HttpOnly` cookie + Web single-flight refresh implemented and verified locally on `feat/cucsur-auth-047-web-refresh`; awaiting PR/merge before Slice 3).

Queued after `CUCSUR-AUTH-047`: `CUCSUR-MOB-046` (optional biometric unlock) and `CUCSUR-API-048` (`RateLimitStore` interface + multi-instance test).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (after feat/cucsur-auth-047-web-refresh merges). Implement Slice 3 of docs/tasks/CUCSUR-AUTH-047.md (apps/mobile: store refreshToken in expo-secure-store, single-flight Axios refresh interceptor, logout wiring, unit tests) on feat/cucsur-auth-047-mobile-refresh.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
