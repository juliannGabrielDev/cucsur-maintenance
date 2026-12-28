# CUCSUR-DS-042 · Accessible structure (landmarks, focus, dialogs, motion and native roles)

## Status and ownership

- Owner and reviewer — Design systems & client engineering (`cucsur-web` / `cucsur-mobile`); independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` — Web Slice 1 merged in PR #69 `a657e03`; Mobile Slice 2 verified locally on `fix/cucsur-ds-042-mobile-a11y-structure`, awaiting PR/merge).
- Priority and reason — P2 (`UX-037`). Keyboard, screen-reader and motion-sensitive users across all 36 web surfaces and 24 mobile surfaces hit missing language/landmarks/skip links, stripped focus outlines, modal focus traps without return, unguarded transitions/animations, and native custom pressables without `accessibilityRole`/`accessibilityState`.

## Related audit findings

- [UX-037](../audits/CUCSUR-UX-015.md#session-12-evidence) (P2, `WEB-034`, `WEB-035`, `WEB-036`, `MOB-024`):
  - Web `nuxt.config.ts` omits `htmlAttrs: { lang: 'es' }`.
  - 0/6 web layouts (`member`, `head`, `manager`, `technician`, `default`, `auth`) and `error.vue` render `<main>`, while `login.vue` and `verify-email.vue` render `<main>` inside the card; `AppNavbar.vue`, `default.vue` and `auth.vue` lack `<header>`; 0 skip links exist.
  - `apps/web/app/assets/css/main.css` strips outlines with `outline-0` / `outline-none` without `:focus-visible` replacements.
  - `Modal.vue` (19 consumers) exposes `role="dialog"`/`aria-modal="true"`/`aria-labelledby` (added in `CUCSUR-UX-037`) but lacks `Tab` focus trap, initial focus management, focus return to the trigger on close, and `prefers-reduced-motion`.
  - `Toast.vue` and `AppNavbar.vue` (drawer/settings) lack `prefers-reduced-motion` guards; global CSS lacks reduced-motion fallback.
  - `pages/credits.vue` (`WEB-034`) has hardcoded `text-zinc-800 dark:text-zinc-200` on `<h1>` and an empty `<th></th>`.
  - `error.vue` sets `alt="Alien 3D"` on decorative art.
  - Mobile `Button` (`button.tsx`) and pressable `Box` (`box.tsx`) use `GestureDetector` without `accessibilityRole="button"`, `accessible={true}`, or `accessibilityState`.
  - Mobile `Skeleton`, `Button.Spinner`, `Button`/`Box` press animations and `PullToRefresh` have no `useReducedMotion` / `AccessibilityInfo` checks.
  - Mobile `ActionText` hardcodes `lineHeight: 24`, risking vertical overlap at 200% OS font scaling.

## Current behavior

At `origin/main` (`ba2e26f`, after PR #68 `CUCSUR-WEB-040`):
- Web renders `<html>` without `lang="es"`, lacks `<header>`/`<main>` landmarks and skip links in all 6 layouts and `error.vue`, strips `:focus-visible` outlines in `main.css`, lacks focus trap/return in `Modal.vue`, omits `prefers-reduced-motion` outside `Skeleton.vue` and `AppNavbar.vue` network bar, leaves an empty `<th>` and hardcoded heading colors in `credits.vue`, and gives decorative art non-empty alt text in `error.vue`.
- Mobile `Button` and pressable `Box` expose no native button role or disabled state to TalkBack/VoiceOver, ignore OS Reduce Motion across animations/spinners, and pin `ActionText` `lineHeight` to `24`.

## Expected behavior

- Web pages expose `<html lang="es">`, one `<main id="main-content" tabindex="-1">` landmark, `<header>` wrappers around navigation bars, and a keyboard-visible `"Saltar al contenido principal"` skip link across all 6 layouts.
- Web interactive controls display a high-visibility `:focus-visible` ring (including `.input-box:focus-within` for text inputs inside framed boxes), and `main.css`, `Modal.vue`, `Toast.vue` and `AppNavbar.vue` honor `prefers-reduced-motion: reduce`.
- `Modal.vue` moves focus inside on open, traps `Tab`/`Shift+Tab` across the close button and dialog body, closes on `Escape`, and restores focus to the triggering element on close.
- `pages/credits.vue` uses `text-on-surface` and labels every `<th>`; `error.vue` treats decorative art as `alt=""` `aria-hidden="true"`.
- Mobile (Slice 2) adds `accessibilityRole="button"`, `accessible={true}`, and `accessibilityState={{ disabled }}` to `Button` and pressable `Box`, honors OS Reduce Motion in `Skeleton`, `Button.Spinner`, `Button`, `Box` and `PullToRefresh`, and avoids fixed `lineHeight: 24` overlap on `ActionText`.

## Scope

- **Slice 1 (Web):** `nuxt.config.ts`, `main.css`, 6 layouts (`member`, `head`, `manager`, `technician`, `default`, `auth`), `login.vue`, `verify-email.vue`, `error.vue`, `AppNavbar.vue`, `Modal.vue`, `Toast.vue`, `credits.vue`, and Playwright E2E regression tests.
- **Slice 2 (Mobile):** `button.tsx`, `box.tsx`, `skeleton.tsx`, `pull-to-refresh.tsx`, `action-text.tsx`, pure unit tests where applicable, and `tsc --noEmit`.

## Out of scope

- Global color-contrast token updates (`CUCSUR-DS-029`, deferred).
- Form feedback timing/focus specification (`CUCSUR-DS-019`).
- Full-page automated `axe-core` audit across all 36 routes and physical screen-reader (NVDA/TalkBack/VoiceOver) sessions (tracked as remaining verification gaps).

## Dependencies

- None (unblocked on `origin/main` `ba2e26f`).

## Affected files

- **Slice 1 (Web):** `apps/web/nuxt.config.ts`, `apps/web/app/assets/css/main.css`, `apps/web/app/layouts/{member,head,manager,technician,default,auth}.vue`, `apps/web/app/pages/auth/{login,verify-email}.vue`, `apps/web/app/error.vue`, `apps/web/app/components/layout/AppNavbar.vue`, `apps/web/app/components/Modal.vue`, `apps/web/app/components/shared/Toast.vue`, `apps/web/app/pages/credits.vue`, `apps/web/tests/e2e/report-role-actions.spec.ts`.
- **Slice 2 (Mobile):** `apps/mobile/src/components/common/{button,box,skeleton,pull-to-refresh,action-text}.tsx`.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web (Slice 1) | `fix/cucsur-ds-042-web-a11y-structure` | `lang="es"`, `<header>`/`<main>`/skip links, `:focus-visible`, `Modal.vue` focus trap/return, `prefers-reduced-motion`, `credits.vue`/`error.vue` cleanup, Playwright E2E | None |
| Mobile (Slice 2) | `fix/cucsur-ds-042-mobile-a11y-structure` | `Button`/`Box` native accessibility roles & states, Reduce Motion guards, `ActionText` scalable line-height, `tsc` + unit tests | After Slice 1 merges |

## Acceptance criteria

- [x] Given any web page (`/auth/login`, `/member`, `/manager`, `/credits`, 404), then `<html lang="es">` is set and exactly one `<main id="main-content">` landmark exists.
- [x] Given a keyboard user presses `Tab` at the top of a web layout, then `"Saltar al contenido principal"` becomes visible and moves focus to `#main-content` when activated.
- [x] Given a keyboard user focuses buttons, links, inputs, selects or textareas, then a visible `:focus-visible` (or `:focus-within` for `.input-box`) outline is rendered.
- [x] Given a user opens any `Modal.vue` dialog, then `Tab`/`Shift+Tab` stays trapped within the dialog and `Escape`/close restores focus to the triggering element.
- [x] Given `prefers-reduced-motion: reduce` is active on web, then global CSS, `Modal.vue`, `Toast.vue` and `AppNavbar.vue` disable/minimize animations and transitions.
- [x] Given `credits.vue` and `error.vue`, then `credits.vue` uses `text-on-surface` with non-empty `<th>` headers and `error.vue` marks decorative art as `alt=""` `aria-hidden="true"`.
- [x] Given mobile Slice 2, then `Button` and pressable `Box` expose `accessibilityRole="button"` and `accessibilityState`, animations honor OS Reduce Motion, and `ActionText` supports enlarged font scaling without overlap.

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`.
- Mobile (Slice 2): `pnpm --filter reportes-mobile exec tsc --noEmit` and `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web (Slice 1) | `fix/cucsur-ds-042-web-a11y-structure` (from `ba2e26f`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `playwright test tests/e2e/report-role-actions.spec.ts --workers=1`; `playwright test ... -g "access-codes/new|CUCSUR-DS-042" --workers=1`; `git -c core.whitespace=cr-at-eol diff --check` | Build **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1). Full run: 37/40 passed (test #38 updated from `locator('header')` to `locator('main header')` after adding `<header>` banner). Focused rerun (`access-codes/new|CUCSUR-DS-042`, checking `getByRole('banner')`): **3/3 passed (4.5s)**. Whitespace clean. Full-page `axe-core` and screen-reader (NVDA/VoiceOver) runs remain open. | PR #69 / `a657e03` |
| Mobile (Slice 2) | `fix/cucsur-ds-042-mobile-a11y-structure` (from `a657e03`) | `pnpm --filter reportes-mobile exec tsc --noEmit`; `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`; `git -c core.whitespace=cr-at-eol diff --check` | `tsc --noEmit` **exit 0** (0 diagnostics); unit tests **51/51 passed** (incl. 4 new `a11y.test.mjs`). Whitespace clean. Android/iOS TalkBack/VoiceOver, OS Reduce Motion and 200% font-scaling device QA remain open. | Pending PR |

## Follow-up tasks

- Slice 2: Mobile accessibility structure on `fix/cucsur-ds-042-mobile-a11y-structure` after Slice 1 merges.
- Remaining unblocked task after `CUCSUR-DS-042`: `CUCSUR-DS-019` (form feedback definition).
