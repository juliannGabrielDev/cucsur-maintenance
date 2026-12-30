# Next session

CUCSUR-AUTH-047 · [Short-lived access tokens & rotated refresh tokens](tasks/CUCSUR-AUTH-047.md) (`Review` — all 3 slices merged: #81 `837b915`, #82 `23ef381`, #83 `80b71cb`; Android/iOS live device QA pending).

`CUCSUR-MOB-046` · [Optional biometric unlock](tasks/CUCSUR-MOB-046.md) (`Deferred` — post-pilot; sliding 30-day refresh tokens from `CUCSUR-AUTH-047` already avoid repeated password prompts).

Recommended next task: **`CUCSUR-API-048`** (`RateLimitStore` interface + multi-instance mock test for horizontal scaling / technical defense, without adding Redis to the single-VM pilot), or remaining pilot release gates (`CUCSUR-AUTH-009` production SMTP/Resend relay, `CUCSUR-OPS-007`, `CUCSUR-REL-008`).

## Fresh chat prompt

    Read AGENTS.md and check Git on main. Implement CUCSUR-API-048 (extract RateLimitStore interface from InMemoryRateLimiter in apps/api/src/common/guards/auth-rate-limit.guard.ts with a multi-instance shared-store unit test; do not add Redis to the single-VM pilot) on feat/cucsur-api-048-rate-limit-store.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
