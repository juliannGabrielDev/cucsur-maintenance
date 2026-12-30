# Next session

CUCSUR-MOB-052 · [Settings screen (mobile)](tasks/CUCSUR-MOB-052.md) (`Review` — implemented and verified locally on `feat/cucsur-mob-052-settings-modal` from `3c760da`; physical device QA pending).

Preceding context: `CUCSUR-WEB-049` merged in PR #85 at `3c760da`.

Queued follow-ups:
- **`CUCSUR-API-048`** (`Ready`) — Extract `RateLimitStore` interface from `InMemoryRateLimiter` + multi-instance mock test for horizontal scaling / technical defense.
- **`CUCSUR-WEB-050`** (`Planned`) — Bilingual Spanish/English i18n wiring the language slot in `SettingsModal`.
- **`CUCSUR-AUTH-051`** (`Planned`) — Real profile photo upload (API + Web + Mobile).
- Remaining pilot release gates (`CUCSUR-AUTH-009` production SMTP/Resend relay, `CUCSUR-OPS-007`, `CUCSUR-REL-008`).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (after feat/cucsur-mob-052-settings-modal merges). Implement CUCSUR-API-048 (extract RateLimitStore interface from InMemoryRateLimiter in apps/api/src/common/guards/auth-rate-limit.guard.ts with a multi-instance shared-store unit test; do not add Redis to the single-VM pilot) on feat/cucsur-api-048-rate-limit-store.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
