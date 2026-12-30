# Next session

CUCSUR-AUTH-047 · [Short-lived access tokens & rotated refresh tokens](tasks/CUCSUR-AUTH-047.md) (`Review` — Slice 1 merged in PR #81 at `837b915`; Slice 2 merged in PR #82 at `23ef381`; Slice 3 Mobile implemented and verified locally on `feat/cucsur-auth-047-mobile-refresh`; Android/iOS device QA pending).

Recommended next task: **`CUCSUR-MOB-046`** · [Optional biometric unlock](tasks/CUCSUR-MOB-046.md) (`Ready` — builds on `CUCSUR-AUTH-047`'s rotated `refreshToken` in `expo-secure-store`). Also queued for technical defense: `CUCSUR-API-048` (`RateLimitStore` interface + multi-instance test).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (after feat/cucsur-auth-047-mobile-refresh merges). Implement docs/tasks/CUCSUR-MOB-046.md (optional biometric unlock with expo-local-authentication + expo-secure-store requireAuthentication and password fallback) on feat/cucsur-mob-046-biometric-unlock.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
