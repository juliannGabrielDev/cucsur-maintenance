# CUCSUR-UX-020 · Accessible sign-in validation and feedback

## Status and ownership

- Owner and reviewer — Client engineering (`cucsur-web` + `cucsur-mobile`); design and accessibility review.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` — Slice 1 web merged as PR #72 `72a2d1b`; Slice 2 mobile ready on `fix/cucsur-ux-020-mobile-signin`; device/live QA open).
- Priority and reason — P2 (`UX-001`, `UX-002`). Directly affects every user entering the application and applies the approved [CUCSUR-DS-019](CUCSUR-DS-019.md) form validation and feedback pattern.

## Related audit findings

- [UX-001](../audits/CUCSUR-UX-015.md#web-001--b01--all-roles) (P2, `WEB-001`, `MOB-001`): Web sign-in validated on the first character (`j`), shifting the password field down 12px on blur/typing because `defineField` lacked a touched/blur gate and `loginSchema.email` checked email format before empty input.
- [UX-002](../audits/CUCSUR-UX-015.md#web-001--b01--all-roles) (P2, `WEB-001`, `MOB-001`): Missing explicit `<label for>` / `aria-invalid` / `aria-describedby` / `role="alert"` associations, no `role="alert"` live region on the form-level rejection banner, stale API error banners persisting after editing fields, focus staying on the submit button on invalid submit, missing `aria-label` on the password toggle, mobile `SecureStore` saving email **before** login succeeds, and mobile rendering API errors below the submit button inside `<Input.Error>`.

## Current behavior

At `86ac270` (`main`):
- **Web (`apps/web/app/pages/auth/login.vue`, `apps/web/app/schemas/auth.zod.ts`):**
  1. `loginSchema.email` validates `.email()` before `.min(1)` and does not trim or lowercase input.
  2. `defineField('email')` and `defineField('password')` validate on every model update, showing an invalid-email error on typing `j`.
  3. `<form>` lacks `novalidate`; labels lack `for`; inputs lack `id`, `name`, `autocomplete`, `aria-required`, `aria-invalid`, and `aria-describedby`; email uses `type="text"`.
  4. Password visibility toggle lacks `aria-label` and `aria-pressed`; the `sr-only` remember-me checkbox lacks a visible `focus-within` outline.
  5. Failed submit leaves focus on `¡ACCEDER!` instead of moving focus to the first invalid control.
  6. Editing email or password does not clear `errorMessage`; the form-level error banner lacks `role="alert"`; connection/server errors are not cleanly separated from `401` credential denials.
- **Mobile (`apps/mobile/src/app/auth.tsx`, `apps/mobile/src/schemas/auth.zod.ts`):**
  1. `useForm` omits explicit `mode: 'onTouched'` (relies on defaults); `loginSchema.email` pipes to `z.email()` without an explicit empty-field message.
  2. `SecureStore.setItemAsync(REMEMBERED_EMAIL_KEY, data.email)` runs **before** `await login(data)`, persisting rejected emails.
  3. Form-level `loginError` renders below the submit button in `<Input.Error>` instead of an `accessibilityRole="alert"` banner above `Iniciar Sesión`, and is never cleared when editing fields.
  4. Failed submit validation does not focus/scroll to the first invalid `TextInput`.
  5. API `401`, network/offline, and `500` errors fall back to a single generic `'Error al iniciar sesión.'`.

## Expected behavior

Both clients implement [CUCSUR-DS-019](CUCSUR-DS-019.md) on sign-in:
1. **Neutral first entry:** Typing `j` shows no email error and does not shift the layout.
2. **Blur and submit validation ("reward early, punish late"):** Invalid input is flagged on blur or submit (`novalidate` on web). Once an error is visible, editing the field clears/re-validates it immediately.
3. **Clear empty vs. format vs. domain messages:** Blank/whitespace email reports `"El correo electrónico es obligatorio."`; invalid email format reports `"Ingresa un correo electrónico válido."`; non-UdeG domain reports `"Debe ingresar un correo institucional válido (red UdeG)."`; email is trimmed and lowercased before API submission and remembered-email persistence.
4. **Focus management:** Submitting invalid input moves focus to the first invalid control (email if invalid, otherwise password).
5. **Accessible associations & controls:** Labels bind to inputs, error elements have `role="alert"` (web) / `accessibilityRole="alert"` (mobile), inputs expose `aria-invalid` / `aria-describedby` / `aria-required` and proper `autocomplete`, password toggles expose accessible labels/state, and the web remember-me checkbox exposes a visible keyboard focus ring.
6. **Distinct Spanish form errors & stale clearing:** `401` (invalid credentials, inactive account, unverified email), `403`, `429`, `5xx`, and network/offline errors render in a dedicated `role="alert"` / `accessibilityRole="alert"` banner **above** the submit button with plain Spanish copy. Editing email or password clears that banner immediately.
7. **Safe remembered email:** Both clients persist `remembered_email` / `remembered_user_email` **only after** login succeeds and remove it when unchecked.
8. **Enabled submit when invalid:** Primary submit remains enabled so users can trigger validation; it is disabled only while a login request is in flight.

## Scope

- Web sign-in (`WEB-001`): `apps/web/app/pages/auth/login.vue`, `apps/web/app/schemas/auth.zod.ts`, `apps/web/app/utils/auth-error.ts`, unit tests, and Playwright E2E coverage.
- Mobile sign-in (`MOB-001`): `apps/mobile/src/app/auth.tsx`, `apps/mobile/src/schemas/auth.zod.ts`, `apps/mobile/src/components/forms/password-input.tsx` (a11y label/state only), error helper, and Node unit tests.

## Out of scope

- Registration flow (`/auth/register`, `apps/mobile/src/app/register.tsx`) and email verification (`/auth/verify-email`).
- Password recovery (`CUCSUR-AUTH-045`) and biometric unlock (`CUCSUR-MOB-046`).
- Color contrast token changes (`CUCSUR-DS-029`, deferred).
- API auth endpoint changes (`apps/api/src/modules/auth/auth.service.ts`).

## Dependencies

- [CUCSUR-DS-019](CUCSUR-DS-019.md) — **Done** (PR #71, `86ac270`).
- No backend or migration changes required.

## Affected files

- **Web Slice 1:**
  - `apps/web/app/schemas/auth.zod.ts`
  - `apps/web/app/utils/auth-error.ts`
  - `apps/web/app/pages/auth/login.vue`
  - `apps/web/tests/login-auth.test.mjs`
  - `apps/web/tests/e2e/auth-login.spec.ts`
- **Mobile Slice 2 (pending):**
  - `apps/mobile/src/schemas/auth.zod.ts`
  - `apps/mobile/src/utils/auth-error.ts`
  - `apps/mobile/src/components/forms/password-input.tsx`
  - `apps/mobile/src/app/auth.tsx`
  - `apps/mobile/tests/login-auth.test.mjs`
- **Docs:** `docs/tasks/CUCSUR-UX-020.md`, `docs/tasks/CUCSUR-DS-019.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/tasks/README.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Slice 1 · Web | `fix/cucsur-ux-020-web-signin` | `loginSchema` order/trim/lowercase, `auth-error.ts` classifier, neutral-first `login.vue` with blur/submit validation, focus management, ARIA associations, stale-error clearing, password toggle & checkbox focus ring, unit + Playwright E2E | `CUCSUR-DS-019` (`86ac270`) |
| Slice 2 · Mobile | `fix/cucsur-ux-020-mobile-signin` | `loginSchema` empty-field message, `auth-error.ts`, explicit `mode: 'onTouched'`, `SecureStore` write after login success, form-level `accessibilityRole="alert"` banner above submit, stale-error clearing, focus/scroll to first invalid field, password toggle a11y, unit tests | Slice 1 merged |

## Acceptance criteria

- [ ] Given a clean `/auth/login` (or mobile `/auth`) mount, when the user types `j` into the email field, then no error message appears and adjacent fields do not shift.
- [ ] Given `j` in the email field, when the user blurs the field or clicks submit, then an inline error linked via `aria-describedby` (`role="alert"` / `accessibilityRole="alert"`) appears and invalid submit focuses the first invalid control.
- [ ] Given an empty email submission, then `"El correo electrónico es obligatorio."` appears (not a format error).
- [ ] Given a previously displayed field error, when the user edits the field to a valid institutional email, then the error clears immediately without waiting for another submit.
- [ ] Given a `401` invalid-credentials response, `401` unverified-email message, `500` server error, or network failure, then the corresponding Spanish message appears in a `role="alert"` / `accessibilityRole="alert"` banner **above** the submit button, editing email or password clears it, and the user can retry without losing input.
- [ ] Given "Recordar mi correo" is checked and login fails, then the rejected email is **not** persisted; when login succeeds with trimmed/lowercased email, then that normalized email is persisted (and removed when unchecked).
- [ ] Given keyboard navigation on web, then labels activate inputs, the password toggle exposes accessible name and pressed state, the remember-me checkbox shows a visible focus ring, and valid redirect targets still work (`CUCSUR-UX-032`).

## Regression tests

- **Web Slice 1:**
  - `pnpm --filter reportes-web exec node --test tests/login-auth.test.mjs tests/service-schema.test.mjs`
  - `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`
  - `pnpm --filter reportes-web exec playwright test tests/e2e/auth-smoke.spec.ts tests/e2e/auth-login.spec.ts --workers=1`
- **Mobile Slice 2 (pending):**
  - `pnpm --filter reportes-mobile exec tsc --noEmit`
  - `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`
  - Android & iOS device QA (light/dark themes, keyboard, focus, TalkBack/VoiceOver, offline retry).

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · Web | `fix/cucsur-ux-020-web-signin` (from `86ac270`) | `node --test tests/login-auth.test.mjs tests/service-schema.test.mjs`; `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `playwright test tests/e2e/auth-smoke.spec.ts tests/e2e/auth-login.spec.ts --workers=1` | Unit tests **7/7 passed**; production build **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1); Playwright **12/12 passed (13.2s)**. Note: `apps/web/app/plugins/api.ts` calls `navigateTo('/auth/login')` on any `401`, which may strip `?redirect=` during a failed login attempt (follow-up candidate). Merged via `gh pr view 72`. | PR #72 / `72a2d1b` |
| Slice 2 · Mobile | `fix/cucsur-ux-020-mobile-signin` (from `72a2d1b`) | `pnpm --filter reportes-mobile exec tsc --noEmit`; `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` | `tsc --noEmit` **exit 0** (0 diagnostics); Node unit tests **55/55 passed** (incl. 4 new `login-auth.test.mjs`). Android/iOS device QA (light/dark themes, keyboard/focus, TalkBack/VoiceOver, offline retry) remains open. | Pending PR |

## Follow-up tasks

- After Slice 2 merges, prepare `docs/tasks/CUCSUR-UX-034.md` (fault/service submission feedback, `UX-013`–`UX-016`) using [TEMPLATE.md](TEMPLATE.md). Keep `UX-001` and `UX-002` open until Android/iOS device QA, live API, and screen-reader checks pass.
