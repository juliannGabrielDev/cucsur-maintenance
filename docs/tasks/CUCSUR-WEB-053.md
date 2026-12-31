# CUCSUR-WEB-053 · Web UI polish (mobile footer, mobile settings layout, inverse badge, heading rhythm)

## Status and ownership

- Owner and reviewer — Web contributor (`cucsur-web` / `cucsur-reviewer`)
- Live status — [Pilot queue](README.md) (`CUCSUR-WEB-053`)
- Priority and reason — Medium/High visual usability fix requested directly by the maintainer for mobile and desktop web before continuing `CUCSUR-WEB-050` Slice 2.

## Current behavior

On `origin/main` (`d446b7d`):
1. **Mobile footer (`Footer.vue`)**: Disabled footer items render `Icon + label + Próximamente` in a non-wrapping flex row inside a 2-column grid (`sm:grid-cols-4`). On narrow mobile screens, the `PRÓXIMAMENTE` pill overflows its column, overlaps neighboring columns, clips past the right edge, and squeezes multi-word labels into narrow vertical stacks.
2. **Mobile settings modal (`SettingsModal.vue`)**: Below `768px`, the modal renders a horizontal 3-column tab bar (`General`, `Notificaciones`, `Sesión`) instead of the single vertical scrollable section layout established in the mobile app (`apps/mobile/src/components/screens/settings.tsx`).
3. **Notification badge (`AppNavbar.vue`)**: The unread counter pill uses `bg-danger` with dark text instead of the semantic inverse surface container token (`bg-inverse-surface-container-low` / `text-inverse-on-surface`).
4. **Title-to-subtitle spacing**: Base `h1` and `.text-h1` use `leading-snug` (`1.375`), and `.text-h1--super` / `.page__title` inherit it at `6xl`/`7xl`, creating excessive empty vertical space between hero titles and subtitles across views (amplified by `gap-1`/`gap-2` and `mt-2`).

## Expected behavior

1. Footer `Próximamente` pills stay inside their grid columns with no overlap or clipping across mobile, tablet, and desktop widths; columns switch from 2 to 4 at `md:` (`768px`).
2. `SettingsModal.vue` keeps its exact left-rail tabbed layout on desktop (`>= 768px`) and renders a single vertical scrollable list of sections (`Cuenta y perfil`, `Apariencia`, `Idioma`, `Notificaciones`, `Sesiones activas`, `Cerrar sesión`) with colored mobile section indicators, compact 3-column theme selector, and full-width mobile buttons below `768px`.
3. `AppNavbar.vue` unread notifications badge uses `bg-inverse-surface-container-low text-inverse-on-surface` so it renders dark (`zinc-950`) with light text in light mode and light (`white`) with dark text in dark mode.
4. `h1` / `.text-h1` tighten to `leading-tight`, `.text-h1--super` and role home `.page__title` use `leading-[1.08]`, and view header gaps/subtitle margins tighten across role homes and manager list/form headers.

## Scope

- `apps/web` only (`Footer.vue`, `AppNavbar.vue`, `SettingsModal.vue`, `main.css`, role home headers, manager list/form headers, Playwright regression spec).

## Out of scope

- `CUCSUR-WEB-050` Slice 2 (Web bilingual i18n) — remains queued next.
- Mobile app UI changes.
- API or schema changes.

## Affected files

- `apps/web/app/components/Footer.vue`
- `apps/web/app/components/layout/AppNavbar.vue`
- `apps/web/app/components/shared/SettingsModal.vue`
- `apps/web/app/components/shared/PushNotificationToggle.vue`
- `apps/web/app/assets/css/main.css`
- `apps/web/app/pages/member/index.vue`
- `apps/web/app/pages/head/index.vue`
- `apps/web/app/pages/technician/index.vue`
- `apps/web/app/pages/manager/index.vue`
- `apps/web/app/pages/manager/access-codes/index.vue`
- `apps/web/app/pages/manager/reports/faults/index.vue`
- `apps/web/app/pages/manager/departments/index.vue`
- `apps/web/app/pages/manager/access-codes/new.vue`
- `apps/web/app/pages/manager/departments/new.vue`
- `apps/web/app/pages/manager/users/new.vue`
- `apps/web/tests/e2e/web-ui-polish.spec.ts`

## Acceptance criteria

- [x] On a `375×812` viewport, every `.footer__soon` badge and `.footer__link` fits cleanly inside its column with zero overlap and zero clipping.
- [x] On a `375×812` viewport, `SettingsModal` renders no `role="tablist"` / `role="tab"` and shows all settings sections vertically in one scroll area with active sessions loaded automatically.
- [x] On a `1280×800` viewport, `SettingsModal` retains the left vertical rail and tab switching behavior (`settings-modal.spec.ts` passes).
- [x] `AppNavbar` unread badge uses `bg-inverse-surface-container-low text-inverse-on-surface` in both light and dark modes (not `bg-danger`).
- [x] Hero title line-height ratio is `<= 1.12` and title-to-subtitle gap is tightened cleanly without clipping accents or descenders.

## Regression tests

- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`
- `pnpm --filter reportes-web exec playwright test tests/e2e/settings-modal.spec.ts tests/e2e/web-ui-polish.spec.ts`
- Visual inspection of Chromium screenshots at `375×812` and `1280×800` (light + dark modes).

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web UI polish | `fix/cucsur-web-053-ui-polish` (from `d446b7d`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` + `pnpm --filter reportes-web exec playwright test tests/e2e/settings-modal.spec.ts tests/e2e/web-ui-polish.spec.ts` + Chromium screenshots (`375×812` and `1280×800`, light/dark) | Build exit 0; **5/5 Playwright passed (7.4s)**; visual inspection confirmed zero footer badge overlap/clipping, vertical mobile settings layout matching mobile app with colored section indicators (desktop rail unchanged), dark/inverse notification badge in light and dark modes, and tightened title→subtitle spacing. | Pending PR/merge |

## Follow-up tasks

- Resume **`CUCSUR-WEB-050` Slice 2 · Web i18n** on `feat/cucsur-web-050-web-i18n` once `CUCSUR-WEB-053` is reviewed/merged.
