# CUCSUR-AUTH-047 · Short-lived access tokens & rotated refresh tokens

## Status and ownership

- Owner and reviewer — API (`cucsur-api`), Database (`cucsur-database`), Web (`cucsur-web`), Mobile (`cucsur-mobile`); security review (`cucsur-security`).
- Live status — [Pilot queue](README.md) (`Review` — Slice 1 merged in PR #81 at `837b915`; Slice 2 merged in PR #82 at `23ef381`; Slice 3 Mobile implemented locally on `feat/cucsur-auth-047-mobile-refresh`; Android/iOS device QA pending).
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

- [x] `POST /auth/login` returns a 15-minute access token and a 30-day refresh token stored only as SHA-256 hash.
- [x] `POST /auth/refresh` rotates the refresh token atomically and returns a fresh pair.
- [x] Replaying a previously rotated refresh token revokes the entire `familyId` and returns `401`.
- [x] Concurrent refresh calls with the same token produce exactly one `201` and one `401`.
- [x] Password reset/change and user deactivation revoke all refresh tokens for that user.
- [x] Web and Mobile replay concurrent `401` requests using a single refresh flight and log out cleanly if refresh fails.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · API + DB | `feat/cucsur-auth-047-refresh-tokens` | `pnpm --filter reportes-backend exec prisma generate`; `pnpm --filter reportes-backend test`; `pnpm --filter reportes-backend build`; disposable `postgres:16-alpine` `prisma migrate deploy` + `pnpm --filter reportes-backend test:e2e` | Prisma client generated (v7.9.1); Jest **15/15 suites, 176/176 passed** (incl. `RefreshRateLimitGuard` defaulting to `200`/15m for campus NAT on `/auth/refresh` and `/auth/logout`); Nest build **exit 0**; **23/23 migrations** applied on fresh PG 16 (`cucsur_test`); E2E **20/20 passed (0 failed)**. | PR #81 (`837b915`) |
| Slice 2 · API `HttpOnly` cookie + Web | `feat/cucsur-auth-047-web-refresh` | `pnpm --filter reportes-backend test && pnpm --filter reportes-backend build`; disposable `postgres:16-alpine` `prisma migrate deploy` + `test:e2e`; `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test tests/e2e/token-refresh.spec.ts tests/e2e/auth-login.spec.ts tests/e2e/auth-smoke.spec.ts` | Jest **16/16 suites, 179/179 passed**; API build **exit 0**; E2E **20/20 passed (0 failed)**; Web build **exit 0**; Playwright **14/14 passed (8.8s)**; local dev DB migrated (`20261229200000_add_refresh_tokens`). | PR #82 (`23ef381`) |
| Slice 3 · Mobile | `feat/cucsur-auth-047-mobile-refresh` (based on `23ef381`) | `pnpm --filter reportes-mobile exec tsc --noEmit && pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` | `tsc --noEmit` **exit 0 (0 diagnostics)**; mobile unit tests **64/64 passed (0 failed)** incl. new `tests/token-refresh.test.mjs` covering `isPublicAuthPath`, `shouldAttemptRefresh`, single-flight concurrency, reset, and error recovery. Android/iOS runtime QA against live API pending. | Pending PR |

## Follow-up tasks

- **`CUCSUR-MOB-046`** (biometric unlock) builds directly on top of the rotated `refreshToken` stored in `expo-secure-store`.

## Active session limits decision

- **Decision (confirmed with maintainer):** Cap concurrent active session families at **5 per user** (`DEFAULT_MAX_ACTIVE_SESSIONS = 5`, configurable via `MAX_ACTIVE_SESSIONS`).
- **Eviction policy:** Automatic **FIFO** inside the login transaction — revokes the oldest (least recently refreshed/created) active session family/families before allowing the new login.
- **Notification:** **Silent** (server log only; no email or in-app notification).
