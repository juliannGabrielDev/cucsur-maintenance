# CUCSUR-MOB-052 · Settings screen (mobile)

## Status and ownership

- Owner and reviewer — Mobile (`cucsur-mobile`), API (`cucsur-api`).
- Live status — [Pilot queue](README.md) (`Review` — implemented and verified locally on `feat/cucsur-mob-052-settings-modal`; physical Android/iOS device QA pending).
- Priority and reason — Native parity with `CUCSUR-WEB-049` (PR #85 merged at `3c760da`). Replaces the compact `TopAppBar` dropdown with a dedicated native `/settings` screen built with the app's own component system (`SectionTitle`, `Box`, `Button`, `Tag`, `StyledText`) and vertical grouped sections instead of a web-style tab bar, plus tappable greeting avatars on all four role home screens.

## Current behavior

At `3c760da` (`main`):
- Tapping `ellipsis-horizontal` in `TopAppBar` opens a small dropdown containing only `Mi perfil` and `Cerrar Sesión`.
- There is no in-app theme switcher (`Claro` / `Oscuro` / `Sistema`), no active sessions viewer or per-device revocation, no `logoutAll` UI, and no language placeholder.
- Greeting `<Avatar>` elements on `(member)`, `(head)`, `(technician)`, and `(manager)` home screens are not interactive.
- `GET /auth/sessions` only detects `isCurrent` from the Web `HttpOnly` cookie, not from mobile requests that hold `refreshToken` in `expo-secure-store`.

## Expected behavior

1. **API (`apps/api`):** `GET /auth/sessions` accepts an optional `x-refresh-token` header fallback (when no cookie is present) so Mobile accurately identifies its own session as `isCurrent: true`.
2. **Theme preference (`use-theme-store.ts`):** Persists `light | dark | system` in `expo-secure-store`, applying both `Uniwind.setTheme()` and `Appearance.setColorScheme?.()` so utility classes and `StyleSheet` hooks stay synchronized.
3. **Native Settings screen (`components/screens/settings.tsx` + `/settings` route in all 4 roles):** Opened from the `TopAppBar` settings gear button (`accessibilityLabel="Configuración"`), using `SectionTitle`, `Box`, `Button`, `Tag`, `StyledText`, `DotBackground`, and `useCustomAlert`:
   - **Cuenta y perfil:** Pressable `<Box>` card (`Avatar`, name, email, `ROLE_CONFIG` `<Tag>`, chevron) navigating to `/my-profile`.
   - **Preferencias:** **Tema** (`Claro` / `Oscuro` / `Sistema`) + **Idioma** (`Español (México)` active `<Tag>` + `English · Próximamente` `<Tag>`).
   - **Notificaciones:** Pressable `<Box>` row navigating to `/notifications` with honest post-pilot note for native push.
   - **Sesiones activas:** Active sessions list (`GET /auth/sessions` with `x-refresh-token`), **Sesión actual** `<Tag>` vs **Revocar** `<Button>` (`DELETE /auth/sessions/:familyId`), retryable `<ErrorState>`.
   - **Sesión:** `<Button>` controls for single-device and all-devices logout using `useCustomAlert` confirmation.
4. **Tappable home avatars:** Tapping the greeting `<Avatar>` on all 4 role home screens navigates to `/my-profile`.
5. **Friendly mobile device label:** Login sends `Mobile · <model> (<OS>)` via `expo-device`.

## Scope

- `apps/api`: `x-refresh-token` header fallback in `AuthController.listSessions` (+ `auth.controller.spec.ts`), `X-Refresh-Token` in CORS `allowedHeaders`.
- `apps/mobile`: `use-theme-store.ts`, `utils/settings.ts`, `hooks/use-sessions.ts`, `components/screens/settings.tsx`, 4 `(role)/settings.tsx` routes and `(role)/_layout.tsx` registrations, `TopAppBar`, `_layout.tsx` theme restore, `use-auth-store.ts` (`logout(logoutAll)` + `deviceLabel`), 4 home screens tappable avatar, `tests/settings.test.mjs`.

## Out of scope

- Real Expo Push registration/backend integration (separate mobile push task).
- Full bilingual i18n dictionary (`CUCSUR-WEB-050`).
- Physical device dark-mode/animation QA (tracked for review).

## Dependencies

- `CUCSUR-AUTH-047` merged (`837b915`, `23ef381`, `80b71cb`).
- `CUCSUR-WEB-049` merged (`3c760da`).

## Acceptance criteria

- [x] `TopAppBar` gear button navigates to the native `/settings` screen built with `SectionTitle`, `Box`, `Button`, `Tag`, and `StyledText`.
- [x] Theme switcher persists preference across app launches and updates theme state.
- [x] Language slot shows `Español (México)` active and `English` disabled `"Próximamente"`.
- [x] Active sessions list identifies the current mobile device (`isCurrent: true` via `x-refresh-token`), revokes other devices, and supports two-step single/all-device logout.
- [x] Tapping `<Avatar>` on all 4 role home screens opens `/my-profile`.
- [x] `tsc --noEmit` exits 0 and all mobile unit tests pass.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · API + Mobile | `feat/cucsur-mob-052-settings-modal` (based on `3c760da`) | `pnpm --filter reportes-mobile exec tsc --noEmit && pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`; `pnpm --filter reportes-backend build && pnpm --filter reportes-backend test` | `tsc --noEmit` **exit 0 (0 diagnostics)**; mobile unit tests **68/68 passed (0 failed)** incl. `tests/settings.test.mjs`; API build **exit 0**; Jest **17/17 suites, 183/183 passed** (incl. `auth.controller.spec.ts`). `cucsur-reviewer`: **Approved with notes** (all non-blocking doc/test/duplicate-alert notes resolved). Device QA pending (theme toggle, light/dark borders, sessions list, logoutAll, Expo Web `SecureStore` if targeted). | Pending PR |

## Follow-up tasks

- `CUCSUR-WEB-050` · Bilingual Spanish/English i18n.
- `CUCSUR-AUTH-051` · Real profile photo upload.
- `CUCSUR-API-048` · Pluggable `RateLimitStore` interface + multi-instance test.
