# CUCSUR-AUTH-045 · Password recovery

## Status and ownership

- Owner and reviewer — API (`cucsur-api`), Database (`cucsur-database`), Web (`cucsur-web`), Mobile (`cucsur-mobile`); security review (`cucsur-security`).
- Live status — [Pilot queue](README.md) (`Review` — PR #79 merged into `main` at `63adb3d`; dev DB `reportesdb` migrated 22/22; mobile manually verified; live SMTP/Resend relay and deferred hardening notes remain open).
- Priority and reason — Account access and security. Users who forget their password currently have no self-service recovery path and require manual administrator intervention.

## Related audit findings

- Pilot baseline and [pilot queue](README.md) follow-up after `CUCSUR-AUTH-044` (verified institutional email change, merged in PR #78 at `6755fe4`).
- OWASP Forgot Password & Session Management practices: CSPRNG tokens stored only as SHA-256 hashes, single-use expiration, non-enumerating responses, rate limiting, and session invalidation after password reset.

## Current behavior

At `6755fe4` (`main`):
- `AuthController` exposes `/auth/login`, `/auth/register`, `/auth/verify-email`, `/auth/confirm-email-change`, `/auth/resend-verification`, and `/auth/validate-code`.
- No `PasswordResetToken` table, `forgot-password` or `reset-password` endpoint, or password-recovery email template exists.
- `User` has no `tokenVersion` counter, so previously issued 7-day JWTs cannot be revoked upon password reset.

## Expected behavior

1. **Request recovery (`POST /auth/forgot-password`):**
   - Public and protected by `AuthRateLimitGuard`.
   - Accepts `{ email }` validated with `@IsEmail()` (no institutional-domain filter on request to avoid leaking account eligibility).
   - Always returns the same generic success message: `{ success: true, message: 'Si el correo está registrado y activo, recibirás un enlace para restablecer tu contraseña.' }`.
   - Only for existing, active (`isActive === true`), and verified (`emailVerifiedAt !== null`) accounts: invalidates prior unused reset tokens, creates a new `PasswordResetToken` (CSPRNG 32-byte `base64url` token stored solely as SHA-256 `tokenHash`, configurable TTL via `PASSWORD_RESET_TTL_MINUTES`, default 60 minutes), and sends a Spanish Neo-Brutalist HTML + plain-text email containing `${APP_WEB_URL}/auth/reset-password?token=...`.
   - Mail delivery failures during `forgot-password` are logged server-side and do not leak account existence.
2. **Reset password (`POST /auth/reset-password`):**
   - Public and protected by `AuthRateLimitGuard`.
   - Accepts `{ token, newPassword }` where `newPassword` requires 8–72 characters (matching `UpdateMyProfileDto` minimum and bcrypt's 72-byte limit).
   - Rejects unknown, used, expired, or inactive-account tokens with `400 BadRequestException` before mutating data.
   - Atomically consumes the token (`updateMany` with `usedAt: null` and `expiresAt > now`), hashes `newPassword` with bcrypt (10 rounds), updates `User.password`, increments `User.tokenVersion` (immediately revoking prior HTTP and Socket.IO JWT sessions), and invalidates any remaining unused reset tokens for that user.
   - Sends a best-effort Spanish Neo-Brutalist security confirmation email (`sendPasswordChangedNotice`) to the user's address.
3. **Session revocation (`AuthGuard` & `NotificationsGateway`):**
   - `AuthService.login` embeds `tokenVersion` in signed JWTs.
   - `AuthGuard` rejects tokens whose `tokenVersion` claim (defaulting to `0` for legacy tokens) does not match `User.tokenVersion` with `401 UnauthorizedException`.
   - `NotificationsGateway` stores `tokenVersion` on connection and disconnects sockets whose `tokenVersion` no longer matches `User.tokenVersion`.
4. **Clients (Slice 2 — separate PR/slice):**
   - Web (`/auth/forgot-password`, `/auth/reset-password`, whitelisted in `auth.global.ts`, link from `/auth/login` `WEB-001`).
   - Mobile (`forgot-password` entry from `MOB-001` login screen + recovery flow / deep-link guidance).

## Scope

- **Slice 1 (API + DB + Mail HTML templates + tests):**
  - Prisma schema & migration `20261229184500_add_password_reset_tokens` (`password_reset_tokens` table + `users.tokenVersion`).
  - `MailService`: configurable `expiryText` on `buildBrutalistEmailHtml`, `sendPasswordResetEmail`, and `sendPasswordChangedNotice`.
  - `ForgotPasswordDto`, `ResetPasswordDto`, `AuthController` (`POST /auth/forgot-password`, `POST /auth/reset-password`), `AuthService` (`forgotPassword`, `resetPassword`, `tokenVersion` claim in `login`).
  - `AuthGuard` and `NotificationsGateway` `tokenVersion` enforcement.
  - Unit tests (`auth.service.spec.ts`, `mail.service.spec.ts`) and disposable PostgreSQL E2E scenario (`apps/api/test/pilot.e2e.cjs`).
- **Slice 2 (Web + Mobile UI):** Pending after Slice 1.

## Out of scope

- Biometric unlock (`CUCSUR-MOB-046`).
- Production SMTP relay / Resend domain configuration (`CUCSUR-AUTH-009`).
- Changing registration password minimum length (`RegisterDto` remains untouched).
- Web and Mobile UI screens (Slice 2 of this task).

## Dependencies

- `CUCSUR-AUTH-044` merged on `main` at `6755fe4` (PR #78).
- Disposable PostgreSQL 16 container (Docker/Podman) for E2E verification.
- Deployed PostgreSQL migration and live SMTP delivery require maintainer authorization / relay details.

## Affected files

- `apps/api/prisma/schema.prisma`
- `apps/api/prisma/migrations/20261229184500_add_password_reset_tokens/migration.sql`
- `apps/api/src/modules/mail/mail.service.ts`
- `apps/api/src/modules/mail/mail.service.spec.ts`
- `apps/api/src/modules/auth/dto/forgot-password.dto.ts`
- `apps/api/src/modules/auth/dto/reset-password.dto.ts`
- `apps/api/src/modules/auth/auth.controller.ts`
- `apps/api/src/modules/auth/auth.service.ts`
- `apps/api/src/modules/auth/auth.service.spec.ts`
- `apps/api/src/common/guards/auth.guard.ts`
- `apps/api/src/modules/notifications/notifications.gateway.ts`
- `apps/api/test/pilot.e2e.cjs`
- `docs/tasks/CUCSUR-AUTH-045.md`
- `docs/tasks/README.md`
- `docs/PROJECT_STATUS.md`
- `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Slice 1 · API + DB + Mail + tests | `feat/cucsur-auth-045-password-recovery` | Prisma migration (`password_reset_tokens`, `tokenVersion`), `MailService` Spanish HTML templates, `forgot-password` / `reset-password` endpoints, JWT revocation, unit & E2E tests | `CUCSUR-AUTH-044` merged (`6755fe4`) |
| Slice 2 · Web + Mobile UI | TBD from `main` after Slice 1 merges | Web `/auth/forgot-password` + `/auth/reset-password` pages + login link, Mobile recovery UI (`MOB-001`), client tests | Slice 1 merged |

## Acceptance criteria

- [x] Given an unknown, unverified, or inactive email, when `POST /auth/forgot-password` is called, then it returns the exact same generic success response without creating a token or sending an email.
- [x] Given a verified, active user, when `POST /auth/forgot-password` is called, then prior unused tokens are invalidated, a new SHA-256-hashed `PasswordResetToken` is persisted with configured expiry (default 60 min), and a Spanish HTML+text reset link is sent via `MailService`.
- [x] Given a valid unused unexpired token and an 8–72 char `newPassword`, when `POST /auth/reset-password` is called, then the token is atomically consumed, `User.password` is updated with bcrypt, `User.tokenVersion` increments, remaining unused reset tokens are invalidated, a Spanish confirmation email is sent (best-effort), and the user can log in with the new password while the old password and prior JWTs fail with `401`.
- [x] Given an invalid, expired, replayed, or inactive-user token (or concurrent replay), when `POST /auth/reset-password` is called, then it returns `400` without updating the password.
- [x] Given `newPassword` shorter than 8 characters or longer than 72 characters, when `POST /auth/reset-password` is called, then validation returns `400`.
- [x] Both `POST /auth/forgot-password` and `POST /auth/reset-password` are protected by `AuthRateLimitGuard`.

## Regression tests

- `pnpm --filter reportes-backend exec prisma generate`
- `pnpm --filter reportes-backend test`
- `pnpm --filter reportes-backend build`
- Disposable PostgreSQL 16 (`postgres:16-alpine`): `pnpm --filter reportes-backend exec prisma migrate deploy` (22/22 migrations) + `pnpm --filter reportes-backend test:e2e`
- `git diff --check`

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · API + DB + Mail + tests | `feat/cucsur-auth-045-password-recovery` (from `6755fe4`) | `prisma generate`; `jest`; `nest build`; disposable `postgres:16-alpine` `prisma migrate deploy` + `test:e2e`; dev `reportesdb` `prisma migrate deploy` + `migrate status` | Initial: Prisma `380ms`, Jest **15/15 (157/157)**, `nest build` exit 0, E2E **19/19 (16.2s)**. Post `cucsur-security` fixes: Jest **15/15 (160/160)**, `nest build` exit 0, disposable Postgres 16 E2E **19/19 (12.3s)** (incl. UTF-8 72-byte & whitespace-only `400`, expired token `400`, async mail delivery, fail-closed missing `tokenVersion` socket disconnect). Dev `reportesdb` migrated (**22/22**, up to date). | Pending PR |
| Slice 2 · Web + Mobile UI | `feat/cucsur-auth-045-password-recovery` | Mobile `tsc --noEmit` + `node --test tests/*.test.mjs`; Web `nuxt build` + `playwright test tests/e2e/password-recovery.spec.ts tests/e2e/auth-login.spec.ts tests/e2e/auth-smoke.spec.ts --workers=1`; manual mobile check | Mobile `tsc --noEmit` **exit 0** (0 diagnostics), `node --test` **61/61 passed**; Web `nuxt build` **exit 0**, Playwright **14/14 passed (18.0s)** (incl. DS-019 focus/neutral first entry, token URL stripping, `no-referrer`, UTF-8 72-byte check, 400 recovery CTA, token-free mobile return). Mobile verified manually by maintainer; live SMTP/Resend relay remains pending. | Pending PR |

## Security review (`cucsur-security`)

- **Fixed in this branch:**
  - `[High]` `NotificationsGateway.emitToAuthorizedSockets` now fails closed when `socket.data.tokenVersion` is missing or non-numeric (with regression test).
  - `[Medium]` `ResetPasswordDto` and web `resetPasswordSchema` enforce UTF-8 72-byte limit (preventing bcrypt silent truncation on multi-byte characters like `ñ`) and reject whitespace-only passwords.
  - `[Medium]` `forgotPassword` and `resetPassword` dispatch mail asynchronously so SMTP/Resend latency does not leak account existence.
  - `[Medium]` `AuthRateLimitGuard` normalizes path casing, query strings, and trailing slashes into one bucket and caps `hits` map size (`10,000`).
  - `[Medium]` Adjacent gap closed in `UsersService`: password changes in `updateProfile`/`update` and `deactivate` now increment `tokenVersion` and invalidate unused `password_reset_tokens`.
  - `[Low]` `validateRuntimeConfig` rejects non-HTTPS `APP_WEB_URL` when set in production; `resetPassword` re-captures `consumeNow` after bcrypt hashing, verifies `emailVerifiedAt !== null`, and unifies invalid-token `400` copy; `/auth/reset-password` sets `meta name="referrer" content="no-referrer"` and strips `?token=` from URL via `router.replace`.
- **Hardening follow-up (`fix/cucsur-auth-045-security-hardening`, from `63adb3d`):**
  - Per-email cooldown on `forgot-password` (`PASSWORD_RESET_COOLDOWN_SECONDS`, default `60`, `0` disables in E2E) skips invalidating recent unused tokens or sending duplicate mail while returning the identical generic `201` response.
  - Configurable Express `trust proxy` (`TRUST_PROXY` env var via `parseTrustProxy`, disabled by default) in `apps/api/src/main.ts`.
  - `APP_WEB_URL` is now required unconditionally in production and must use `https://` (`validateRuntimeConfig`).
  - Daily cron cleanup (`@Cron('0 3 * * *', { timeZone: 'America/Mexico_City' })`) deletes used or expired `password_reset_tokens` rows.
  - Multi-replica note: `InMemoryRateLimiter` is per-process; if the API ever scales past 1 instance, back it with a shared store (e.g., Redis).
  - Verified with `pnpm --filter reportes-backend test` (**15/15 suites, 164/164 passed**), `pnpm --filter reportes-backend build` (**exit 0**), and `git -c core.whitespace=cr-at-eol diff --check` (**exit 0**).

## Follow-up tasks

- Slice 2 of `CUCSUR-AUTH-045`: Web (`/auth/forgot-password`, `/auth/reset-password`, login link) and Mobile (`MOB-001` recovery UI) + client tests after Slice 1 is reviewed/merged.
- Next task after `CUCSUR-AUTH-045`: `CUCSUR-MOB-046` (biometric unlock evaluation & implementation).
