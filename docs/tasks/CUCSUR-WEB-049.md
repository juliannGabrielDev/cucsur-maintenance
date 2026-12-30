# CUCSUR-WEB-049 · Extended settings modal (web)

## Status and ownership

- Owner and reviewer — Web (`cucsur-web`), API (`cucsur-api`); design adherence to [apps/web/DESIGN.md](../../apps/web/DESIGN.md).
- Live status — [Pilot queue](README.md) (`Review` — implemented and verified locally on `feat/cucsur-web-049-settings-modal`; awaiting PR/merge).
- Priority and reason — Usability, visual consolidation, and session control. Consolidates preferences currently split between the compact navbar popover (`AppNavbar.vue`) and the provisional `Notificaciones Push` block on `UserProfile.vue` into a single extended `Modal.vue` settings panel, while surfacing multi-device session management powered by `CUCSUR-AUTH-047` and preparing a clear home for upcoming bilingual i18n (`CUCSUR-WEB-050`).

## Current behavior

At `34eba7c` (`main`):
- Clicking the navbar gear button in `AppNavbar.vue` opens a narrow floating popover (`w-52`) containing only a `Mi perfil` link, a `<select>` theme picker, and a `Cerrar Sesión` button.
- Web Push notification settings (`PushNotificationToggle.vue`) live provisionally as a full-width `.brutalist-section` card at the bottom of `UserProfile.vue` across all four roles.
- Users cannot inspect active sessions or revoke individual devices / all devices from the web UI, even though `CUCSUR-AUTH-047` tracks per-device `refresh_tokens` families and supports `logoutAll: true`.
- There is no placeholder or entry point for language preferences (Spanish / English).

## Expected behavior

1. **Extended `Modal.vue` variant:**
   - Extend `Modal.vue` with opt-in `extended` (taller comfortable desktop layout) and `flush` (full-bleed body for split-rail layouts) props without altering any of the existing modal consumers.
   - Follow `apps/web/DESIGN.md`: Tier 1 soft modal shell (`rounded-3xl bg-surface-dim shadow-2xl`), Tier 1 soft sub-panels (`rounded-2xl bg-surface-container shadow-sm`) inside the modal (no nested `.brutalist-section` — obeys "Don't Use Box in a Box"), and Tier 3 Neo-Brutalist interactive controls (`.btn`, `.pill`, `.tag`, `.box` icon badges, tactile switch).
2. **Extended Settings Modal (`SettingsModal.vue`) triggered from `AppNavbar.vue`:**
   - Clicking the navbar gear button opens the extended modal (`size="4xl"`, `extended`, `flush`) with a responsive split layout (left navigation rail on desktop `md+`, horizontal tab pills on narrow viewports) and three focused sections:
     - **General:**
       - **Cuenta y perfil:** User summary (`UserAvatar`, name, email, role badge) with direct **"Ir a mi perfil"** navigation CTA (`profileHref`) that closes the modal.
       - **Apariencia (Tema):** Tactile selector for **Claro**, **Oscuro**, and **Sistema** synced with `useColorMode()`.
       - **Idioma:** Shows **Español (México)** active and **English** disabled with a **"Próximamente"** badge, preparing the UI slot for `CUCSUR-WEB-050`.
     - **Notificaciones:**
       - Hosts the migrated Web Push notification controls (`PushNotificationToggle` in `embedded` soft mode without `.brutalist-section`), preserving status, switch, and **"Probar"** button, plus a shortcut link to the notifications inbox (`notificationsHref`).
     - **Sesión y seguridad:**
       - Lists active sessions from `GET /auth/sessions` (device label, `"Sesión actual"` tag, started/expires timestamps, per-device **"Revocar"** action via `DELETE /auth/sessions/:familyId`, loading skeleton, and retryable inline error state).
       - Supports **"Cerrar sesión"** (current device, `POST /auth/logout`) and **"Cerrar en todos los dispositivos"** (`POST /auth/logout` with `{ logoutAll: true }`), both with inline two-step confirmation (no `window.confirm`).
   - Quick **"Cerrar sesión"** shortcut remains accessible from the modal sidebar/footer so signing out stays effortless.
3. **Profile cleanup:**
   - Remove the provisional `<PushNotificationToggle />` section from `UserProfile.vue`.
4. **Session endpoints (`apps/api`):**
   - `GET /auth/sessions` (`AuthGuard`): lists active non-revoked, non-expired refresh token families for the authenticated user, marking the caller's cookie family as `isCurrent: true` without exposing hashes or raw tokens.
   - `DELETE /auth/sessions/:familyId` (`AuthGuard`): revokes only the authenticated user's matching `familyId`.
   - Web login (`apps/web/app/pages/auth/login.vue`) sends a friendly `deviceLabel` (e.g. `Web · Chrome en Linux`).

## Scope

- `apps/api`: `GET /auth/sessions`, `DELETE /auth/sessions/:familyId`, unit tests, PostgreSQL E2E scenario.
- `apps/web`: `Modal.vue` (`extended`/`flush` props), `PushNotificationToggle.vue` (`embedded` prop), new `SettingsModal.vue`, `AppNavbar.vue` integration, `UserProfile.vue` cleanup, `login.vue` friendly `deviceLabel`, Playwright E2E test (`tests/e2e/settings-modal.spec.ts`).

## Out of scope

- Full bilingual translation engine and English copy (`CUCSUR-WEB-050`, tracked as a follow-up).
- Unauthenticated `auth.vue` / `default.vue` minimal theme dropdowns.
- Mobile settings modal redesign (`apps/mobile`).

## Dependencies

- `CUCSUR-AUTH-047` merged (`837b915`, `23ef381`, `80b71cb`).

## Affected files

- `apps/api/src/modules/auth/entities/auth.entity.ts`
- `apps/api/src/modules/auth/auth.service.ts`
- `apps/api/src/modules/auth/auth.controller.ts`
- `apps/api/src/modules/auth/auth.service.spec.ts`
- `apps/api/test/pilot.e2e.cjs`
- `apps/web/app/components/Modal.vue`
- `apps/web/app/components/shared/PushNotificationToggle.vue`
- `apps/web/app/components/shared/SettingsModal.vue` (new)
- `apps/web/app/components/shared/UserProfile.vue`
- `apps/web/app/components/layout/AppNavbar.vue`
- `apps/web/app/pages/auth/login.vue`
- `apps/web/app/utils/device-label.ts` (new)
- `apps/web/tests/e2e/settings-modal.spec.ts` (new)
- `docs/tasks/CUCSUR-WEB-049.md`, `docs/tasks/README.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Slice 1 · API sessions + Extended Settings Modal | `feat/cucsur-web-049-settings-modal` | `GET /auth/sessions`, `DELETE /auth/sessions/:familyId`, extended `Modal.vue`, `SettingsModal.vue`, `AppNavbar.vue`, `UserProfile.vue` push migration, unit + E2E + Playwright tests | `CUCSUR-AUTH-047` merged |

## Acceptance criteria

- [x] Clicking the navbar gear button opens the extended settings modal (`role="dialog"`, `aria-modal="true"`) with `Escape` close and focus trap.
- [x] **General** tab exposes the user profile summary + `"Ir a mi perfil"` link, working theme switcher (`Claro` / `Oscuro` / `Sistema`), and language section (`Español (México)` active + `English` disabled `"Próximamente"`).
- [x] **Notificaciones** tab renders Web Push notification controls migrated out of `UserProfile.vue` without nesting `.brutalist-section` inside `Modal.vue`.
- [x] **Sesión y seguridad** tab fetches and displays active sessions (`GET /auth/sessions`), revokes individual non-current devices (`DELETE /auth/sessions/:familyId`), and supports single-device and all-devices logout (`POST /auth/logout` with `logoutAll: true`).
- [x] `UserProfile.vue` no longer renders the provisional `Notificaciones Push` block.
- [x] API denies cross-user session revocation and never exposes `tokenHash` or raw tokens in `GET /auth/sessions`.

## Regression tests

- `pnpm --filter reportes-backend test`
- `pnpm --filter reportes-backend build`
- Disposable PostgreSQL 16 `prisma migrate deploy` + `pnpm --filter reportes-backend test:e2e`
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`
- `pnpm --filter reportes-web exec playwright test tests/e2e/settings-modal.spec.ts tests/e2e/token-refresh.spec.ts tests/e2e/auth-smoke.spec.ts`

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · API + Web | `feat/cucsur-web-049-settings-modal` (based on `34eba7c`) | `pnpm --filter reportes-backend build && pnpm --filter reportes-backend test`; disposable `postgres:16-alpine` `prisma migrate deploy` + `pnpm --filter reportes-backend test:e2e`; `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test tests/e2e/settings-modal.spec.ts tests/e2e/token-refresh.spec.ts tests/e2e/auth-smoke.spec.ts` | API build **exit 0**; Jest **16/16 suites, 181/181 passed**; PG 16 E2E **20/20 passed (0 failed)** incl. `GET /auth/sessions`, `DELETE /auth/sessions/:familyId` ownership check, and zero hash exposure; Web build **exit 0**; Playwright **10/10 passed (9.0s)** covering profile Push removal, modal open, theme/language/notifications/sessions tabs, per-device revoke, and `logoutAll: true`. Visual check on live dev server left to maintainer. | Pending PR |

## Follow-up tasks

- **`CUCSUR-WEB-050`** · Bilingual Spanish/English i18n (wire the language selector prepared in `SettingsModal.vue` once campus translation dictionaries are approved).
- **`CUCSUR-API-048`** · Pluggable `RateLimitStore` interface + multi-instance test (defense / horizontal scaling).
