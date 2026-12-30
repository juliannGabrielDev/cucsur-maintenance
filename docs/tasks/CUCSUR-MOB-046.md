# CUCSUR-MOB-046 · Optional biometric unlock (mobile)

## Status and ownership

- Owner and reviewer — Mobile (`cucsur-mobile`); security review (`cucsur-security`).
- Live status — [Pilot queue](README.md) (`Deferred` — post-pilot; `CUCSUR-AUTH-047` sliding 30-day refresh tokens already eliminate weekly password prompts. Biometric unlock remains optional only for shared/unattended device local privacy).
- Priority and reason — Usability & device security. Campus staff and members reopen the app frequently; optional biometric unlock (fingerprint / Face ID) protects an active local session on shared or unattended devices without forcing repeated password typing.

## Related audit findings

- Pilot queue follow-up after `CUCSUR-AUTH-045` (password recovery, PR #79 merged at `63adb3d`).
- Aligns with `use-auth-store.ts` (`expo-secure-store` `~58.0.3` already installed; `expo-local-authentication` not yet installed).

## Current behavior

At `63adb3d` (`main`):
- `apps/mobile/src/stores/use-auth-store.ts` stores `token` and `user` in `expo-secure-store` without `requireAuthentication: true`.
- On launch, `restoreSession()` immediately unlocks the session as long as `jwt.exp > now`.
- There is no opt-in biometric toggle in profile/settings, no lock screen, and no `expo-local-authentication` dependency.

## Expected behavior

1. **Opt-in only (disabled by default):** Users explicitly enable/disable biometric unlock from their mobile profile/settings screen (`MOB-008`), only when the device has compatible hardware and enrolled biometrics (`hasHardwareAsync()` and `isEnrolledAsync()`).
2. **Hardware-backed gating:** When enabled, the stored session token is protected with `expo-secure-store` (`requireAuthentication: true` with an OS biometric prompt) or gated behind `LocalAuthentication.authenticateAsync()`.
3. **Graceful fallback to password login:** If biometrics fail, are cancelled, are locked out, or are removed from OS settings (invalidating keystore items), the app clears the lock cleanly and falls back to the standard email/password login (`auth.tsx`) without crashing or looping.
4. **Session revocation compatibility:** If the server returns `401` (e.g., password reset incremented `tokenVersion`), the existing unauthorized handler logs out and clears stored credentials as usual.
5. **No password storage:** Never store the user's plaintext password in `SecureStore` or anywhere on device—biometrics strictly unlock the existing JWT session.
6. **App backgrounding (optional policy):** Keep unlock on cold start first; optionally require re-verification after returning from background past a short grace period (e.g., 2 minutes).

## Scope

- **Slice 1 (Dependencies + helper + store):**
  - Install `expo-local-authentication` compatible with Expo SDK 58 (`npx expo install expo-local-authentication`).
  - Add pure helper `apps/mobile/src/utils/biometric-auth.ts` for capability detection, preference checks, and error/fallback classification.
  - Extend `use-auth-store.ts` with `biometricEnabled`, `isLocked`, `enableBiometrics()`, `disableBiometrics()`, and `unlockWithBiometrics()`.
  - Add unit tests in `apps/mobile/tests/biometric-auth.test.mjs`.
- **Slice 2 (UI + native verification):**
  - Add opt-in toggle in mobile profile/settings (`MOB-008`) with clear Spanish copy and hardware-unavailable handling.
  - Add biometric lock overlay/screen before entering authenticated tabs when `isLocked === true`, with a `"Usar contraseña"` fallback button.
  - Native rebuild (`android` / `ios` dev client) and physical device QA (happy path, cancel, lockout, biometric change/removal, logout, expired/revoked JWT `401`).

## Out of scope

- Biometric login on web (`apps/web`).
- Storing user passwords or refreshing JWTs via biometrics.
- Full multi-factor authentication (TOTP / SMS / hardware keys).
- Replacing password recovery (`CUCSUR-AUTH-045`).

## Dependencies

- Expo SDK 58 compatible `expo-local-authentication`.
- **Recommended prerequisite:** [CUCSUR-AUTH-047](CUCSUR-AUTH-047.md) (short-lived access + rotated refresh tokens) so biometric unlock keeps users signed in for 30–90 days without weekly password prompts.
- `app.json` / `app.config.*` plugin configuration for `expo-local-authentication` (iOS `NSFaceIDUsageDescription`, Android `USE_BIOMETRIC`).
- Native rebuild required (cannot be fully tested in standard JS-only reload).
- Physical Android and/or iOS device with enrolled biometrics for final QA.

## Affected files

- `apps/mobile/package.json` (new `expo-local-authentication` dependency)
- `apps/mobile/app.json` (or Expo config plugin entry)
- `apps/mobile/src/utils/biometric-auth.ts` (new helper)
- `apps/mobile/src/stores/use-auth-store.ts`
- `apps/mobile/src/app/_layout.tsx` (locked-state gate)
- `apps/mobile/src/components/screens/my-profile.tsx` (opt-in toggle)
- `apps/mobile/tests/biometric-auth.test.mjs` (new unit tests)
- `docs/tasks/CUCSUR-MOB-046.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Slice 1 · Core + tests | `feat/cucsur-mob-046-biometric-unlock` | `expo-local-authentication`, `biometric-auth.ts` helper, `use-auth-store.ts` opt-in & lock state, unit tests | `CUCSUR-AUTH-045` merged (`63adb3d`) |
| Slice 2 · UI + device QA | Same branch or follow-up PR | Profile toggle (`MOB-008`), lock screen with `"Usar contraseña"` fallback, native rebuild & device QA | Slice 1 |

## Acceptance criteria

- [ ] Given a device without biometric hardware or enrolled biometrics, when viewing profile settings, then the biometric toggle is unavailable/disabled with clear Spanish explanation and login behaves normally.
- [ ] Given a signed-in user with enrolled biometrics, when they enable biometric unlock, then reopening the app prompts Face ID / fingerprint before revealing authenticated screens.
- [ ] Given the biometric prompt is cancelled, fails, or is invalidated by OS enrollment changes, when unlocking, then the user stays locked and can choose `"Usar contraseña"` to return cleanly to `auth.tsx`.
- [ ] Given a `401` from the API (e.g., revoked `tokenVersion` after password reset), when the session is unlocked, then the app logs out and clears stored credentials.
- [ ] User plaintext passwords are never persisted on device.

## Regression tests

- `pnpm --filter reportes-mobile exec tsc --noEmit`
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`
- Native device QA checklist: enable/disable toggle, cold-start unlock (Face ID / fingerprint), cancel prompt, fallback to password login, logout clears biometric preference cleanly, expired/revoked JWT `401` forces login.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · Core + tests | Pending | Pending | Not started | Pending |

## Follow-up tasks

- After `CUCSUR-MOB-046` integrates, continue with remaining pilot release gates (`CUCSUR-AUTH-009` production SMTP/Resend relay, `CUCSUR-OPS-007`, `CUCSUR-REL-008`) or deferred security hardening from `CUCSUR-AUTH-045`.
