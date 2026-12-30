# CUCSUR-AUTH-047 · Short-lived access tokens & rotated refresh tokens

## Status and ownership

- Owner and reviewer — API (`cucsur-api`), Database (`cucsur-database`), Web (`cucsur-web`), Mobile (`cucsur-mobile`); security review (`cucsur-security`).
- Live status — [Pilot queue](README.md) (`Ready` — brief prepared; not started).
- Priority and reason — Security & UX foundation for `CUCSUR-MOB-046` (biometric unlock). Replaces the 7-day JWT access token with a 15-minute access token plus rotated, revocable 30–90 day refresh tokens stored per device, allowing users to stay signed in via fingerprint/Face ID without weekly password prompts.

## Current behavior

At `63adb3d` (`main`):
- `AuthService.login` issues a single 7-day HS256 JWT (`token`).
- There is no `refresh_tokens` table, `POST /auth/refresh`, or server-side `POST /auth/logout`.
- `AuthGuard` and `NotificationsGateway` revalidate `isActive`, `role`, `departmentId`, and `tokenVersion` on every request/event, so revocation works today, but a leaked access token remains valid for up to 7 days unless `tokenVersion` is incremented globally (logging out every device).

## Expected behavior

1. **Database (`refresh_tokens`):**
   - Stores `id`, `userId` (`onDelete: Cascade`), `tokenHash` (SHA-256 unique), `familyId` (for reuse/theft detection), `deviceLabel` (optional), `expiresAt`, `revokedAt`, `replacedById`, `createdAt`.
2. **Short-lived access + rotated refresh (`apps/api`):**
   - `POST /auth/login` returns `{ token, refreshToken, user }` where `token` expires in **15 minutes** and `refreshToken` expires in **30 days** (configurable via `ACCESS_TOKEN_TTL` and `REFRESH_TOKEN_TTL_DAYS`).
   - `POST /auth/refresh` (public, rate-limited):
     - Hashes incoming token, atomically marks it revoked/rotated (`updateMany`), issues a new `{ token, refreshToken }` within the same `familyId`, and rejects expired/revoked tokens with `401`.
     - **Reuse detection:** if an already-rotated token is presented again, revokes the entire `familyId` and forces re-login (`401`).
   - `POST /auth/logout` revokes the current device's refresh token (optional `"logout all"` increments `User.tokenVersion` and revokes all families for the user).
   - Password reset (`CUCSUR-AUTH-045`), password change (`updateProfile`/`update`), and `deactivate` revoke all active refresh tokens for the user in addition to incrementing `tokenVersion`.
3. **Web client (`apps/web`):**
   - Stores `refreshToken` securely (prefer `HttpOnly; Secure; SameSite=Lax` cookie or evaluate trade-off with SSR Nitro middleware).
   - Implements a **single-flight** refresh interceptor so concurrent `401` responses trigger only one `POST /auth/refresh` call and replay pending requests with the new access token.
4. **Mobile client (`apps/mobile`):**
   - Stores `refreshToken` in `expo-secure-store` (eligible for `requireAuthentication: true` in `CUCSUR-MOB-046`).
   - Implements a single-flight Axios refresh interceptor that refreshes silently before logging out on hard `401`.

## Scope

- **Slice 1 · API + DB + tests:** Prisma migration (`refresh_tokens`), `AuthService` (`login`, `refresh`, `logout`, reuse detection, cleanup cron), `AuthController`, `UsersService` revocation hooks, unit & PostgreSQL E2E tests.
- **Slice 2 · Web client:** Single-flight refresh interceptor, cookie/storage handling, logout wiring, Playwright test.
- **Slice 3 · Mobile client:** `use-auth-store.ts` + Axios single-flight refresh interceptor + unit tests.

## Out of scope

- Biometric prompt UI and hardware-key gating (`CUCSUR-MOB-046`, directly follows this task).
- Distributed Redis rate-limit store (`CUCSUR-API-048`).
- Full Passkey / WebAuthn asymmetric device keys.

## Dependencies

- `CUCSUR-AUTH-045` merged (`63adb3d`).
- Design decision before Slice 2: confirm whether web stores `refreshToken` in an `HttpOnly` cookie or cookie/storage aligned with current Nuxt SSR `authToken`.

## Acceptance criteria

- [ ] `POST /auth/login` returns a 15-minute access token and a 30-day refresh token stored only as SHA-256 hash.
- [ ] `POST /auth/refresh` rotates the refresh token atomically and returns a fresh pair.
- [ ] Replaying a previously rotated refresh token revokes the entire `familyId` and returns `401`.
- [ ] Concurrent refresh calls with the same token produce exactly one `201` and one `401`.
- [ ] Password reset/change and user deactivation revoke all refresh tokens for that user.
- [ ] Web and Mobile replay concurrent `401` requests using a single refresh flight and log out cleanly if refresh fails.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · API + DB | Pending | Pending | Not started | Pending |

## Follow-up tasks

- **`CUCSUR-MOB-046`** (biometric unlock) builds directly on top of the rotated `refreshToken` stored in `expo-secure-store`.
