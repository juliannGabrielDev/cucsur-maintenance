# CUCSUR-AUTH-044 · Verified institutional email change

## Status and ownership

- Owner and reviewer — API (`cucsur-api`), Database (`cucsur-database`), Web (`cucsur-web`), Mobile (`cucsur-mobile`); security review (`cucsur-security`).
- Live status — [Pilot queue](README.md) (`Review` — Slice 1 API + DB and Slice 2 Web + Mobile UI complete on `feat/cucsur-auth-044-verified-email-change`, awaiting PR/merge).
- Priority and reason — Security & account recovery. Previously `PATCH /users/me/edit` replaced `User.email` immediately without domain validation or email-ownership verification, risking account hijacking or accidental lockout.

## Current behavior

At `650fa0e` (`main`):
- `UpdateMyProfileDto.email` validates `@IsEmail()` only (no institutional UdeG domain `@Matches`).
- `UsersService.updateProfile()` updates `User.email` directly in PostgreSQL without verifying ownership of the new address or notifying the previous address.

## Expected behavior

1. **Institutional domain check:** `PATCH /users/me/edit` rejects non-UdeG emails (`@(cucsur|alumnos|academicos).udg.mx`).
2. **Deferred swap via hashed token:** Requesting a new email stores `User.pendingEmail` and creates an `EmailChangeToken` (SHA-256 `tokenHash`, single-use `usedAt`, 24h expiry), invalidating prior unused tokens. `User.email` remains unchanged until confirmation.
3. **Notifications:** Sends a Spanish verification link (`/auth/verify-email-change?token=...`) to the new address and a best-effort security alert to the previous address.
4. **Atomic confirmation:** Public rate-limited `POST /auth/confirm-email-change` consumes the token atomically (`updateMany` with `usedAt: null` and `expiresAt > now`), rechecks email uniqueness (`409` if taken), replaces `User.email`, clears `pendingEmail`, sets `emailVerifiedAt`, and notifies the previous address (best-effort).
5. **Cancellation:** `POST /users/me/cancel-email-change` clears `pendingEmail` and invalidates unused tokens for the signed-in user.
6. **Clients:** Web (`/auth/verify-email-change` + `UserProfile.vue`) and Mobile (`my-profile.tsx`) display the pending address, allow cancellation, and never show the unverified email as active.

## Scope

- **Slice 1 (API + DB):** Prisma schema & migration (`pendingEmail`, `email_change_tokens`), `MailService` templates, `UpdateMyProfileDto`, `UsersService`, `UsersController`, `AuthController` (`POST /auth/confirm-email-change`), and Jest unit tests.
- **Slice 2 (Web + Mobile):** Web `/auth/verify-email-change` page, `UserProfile.vue` pending banner + cancel button, Mobile `my-profile.tsx` pending banner + cancel button, and client tests.

## Out of scope

- Password recovery (`CUCSUR-AUTH-045`, next task).
- Biometric unlock (`CUCSUR-MOB-046`).

## Acceptance criteria

- [ ] `PATCH /users/me/edit` with a non-UdeG email returns `400`.
- [ ] `PATCH /users/me/edit` with a new valid UdeG email leaves `User.email` unchanged, sets `pendingEmail`, creates a hashed `EmailChangeToken`, sends verification to the new address, and notifies the previous address.
- [ ] `PATCH /users/me/edit` with an email already belonging to another user returns `409`.
- [ ] `POST /auth/confirm-email-change` swaps `User.email`, clears `pendingEmail`, rejects expired/replayed/invalid tokens (`400`), and notifies the previous address.
- [ ] `POST /users/me/cancel-email-change` clears `pendingEmail` and invalidates unused tokens.
- [ ] Web & Mobile display `pendingEmail` clearly with a cancel action and Web completes confirmation on `/auth/verify-email-change`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · API + DB | `feat/cucsur-auth-044-verified-email-change` (from `650fa0e`) | `prisma generate`; `jest`; `nest build`; `prisma migrate deploy` + `node --test test/pilot.e2e.cjs` | Prisma Client generated (`370ms`); Jest **15/15 suites, 148/148 passed** (5 new `CUCSUR-AUTH-044` tests); `nest build` **exit 0**; disposable PostgreSQL 16 (21/21 migrations) E2E **18/18 passed (15.6s)**. Deployed PostgreSQL migration and live SMTP delivery pending. | Pending PR |
| Slice 2 · Web + Mobile | `feat/cucsur-auth-044-verified-email-change` | `tsc --noEmit`; `node --test tests/*.test.mjs`; `nuxt build`; `playwright test tests/e2e/email-change.spec.ts --workers=1` | Mobile `tsc --noEmit` **exit 0** (0 diagnostics), `node --test` **60/60 passed**; Web `nuxt build` **exit 0**, Playwright **2/2 passed (4.7s)**. Android/iOS device QA pending. | Pending PR |

## Follow-up tasks

- After `CUCSUR-AUTH-044` merges, prepare and implement **`CUCSUR-AUTH-045`** (password recovery: `forgot-password` / `reset-password` API + Web + Mobile UI).
