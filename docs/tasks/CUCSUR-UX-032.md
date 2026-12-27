# CUCSUR-UX-032 · Web navigation, empty-state shortcuts and return route

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`); independent review via `cucsur-reviewer`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Ready`, unblocked after `CUCSUR-UX-028` merged on `origin/main`).
- Priority and reason — P2 (`UX-005`, `UX-006`, `UX-007`, `UX-008`). Members hit 404 from empty-state service CTAs, deep links lose destination after sign-in, the mobile navigation drawer lacks keyboard/Escape/route dismissal and focus management, and footer links point to `#`.

## Related audit findings

- [UX-005](../audits/CUCSUR-UX-015.md#session-03-evidence) (P2): Member `/member` `Servicios` empty-state CTAs route to `/member/new-service` (404) instead of `/member/reports/new-service`. (Note: `error.vue` shortcuts were already fixed in `CUCSUR-UX-028` PR #39.)
- [UX-006](../audits/CUCSUR-UX-015.md#session-03-evidence) (P2): `auth.global.ts` drops the requested internal path/query when redirecting anonymous users to `/auth/login`, and `login.vue` always redirects to role home.
- [UX-007](../audits/CUCSUR-UX-015.md#session-03-evidence) (P2): `AppNavbar.vue` mobile drawer lacks `aria-expanded`, does not close on `Escape` or route change (including browser Back), lets Tab escape behind the overlay, and does not restore focus to the opener on close.
- [UX-008](../audits/CUCSUR-UX-015.md#session-03-evidence) (P2): `Footer.vue` renders six dead `#` links (`Documentación`, `Código Fuente`, `Aplicación Web`, `Android`, `iOS`, `Guía del Usuario`) across all four roles while `Créditos` works.

## Current behavior

At `e0de92b`:
- On `/member`, selecting `Servicios` with an empty list and no filters shows `Solicitar un servicio` linking to `/member/new-service` (404).
- Anonymous visits to internal routes such as `/member/reports/123?tab=history` redirect to `/auth/login` without preserving a safe return destination.
- In `AppNavbar.vue`, the mobile menu toggle lacks `aria-expanded`, `Escape` and route changes leave the drawer open, Tab leaves the drawer into page content behind it, and focus does not return to the toggle when closed.
- `Footer.vue` displays dead `#` links alongside working `Créditos`.

## Expected behavior

- Empty-state service CTAs on `/member` navigate to `/member/reports/new-service` on both desktop and narrow layouts.
- `auth.global.ts` passes a safe internal `redirect` query parameter to `/auth/login`, and `login.vue` navigates back to it only when it is a same-origin internal path allowed for the authenticated role (falling back safely to role home for external, malformed, auth-loop, or disallowed paths).
- `AppNavbar.vue` drawer exposes `aria-expanded` on the toggle, traps focus inside the open drawer, dismisses on `Escape` and route changes (including Back), and restores focus to the toggle on cancel/dismiss.
- `Footer.vue` removes or disables dead `#` placeholders while keeping approved working destinations (e.g., `Créditos`).

## Scope

- Web only: `apps/web/app/pages/member/index.vue`, `apps/web/app/middleware/auth.global.ts`, `apps/web/app/pages/auth/login.vue`, `apps/web/app/components/shared/AppNavbar.vue` (or active navbar component), `apps/web/app/components/shared/Footer.vue`, and Playwright E2E regression tests.

## Out of scope

- Mobile navigation stack changes.
- Login timing/validation design guide rules (`CUCSUR-DS-019` / `CUCSUR-UX-020`).

## Dependencies

- [CUCSUR-UX-028](CUCSUR-UX-028.md) (web PR #39 `e0b3b3d`, Toast E2E PR #40 `92bff8c`, mobile PR #41 `cc3be80`).

## Affected files

- `apps/web/app/pages/member/index.vue`
- `apps/web/app/middleware/auth.global.ts`
- `apps/web/app/pages/auth/login.vue`
- `apps/web/app/components/layout/AppNavbar.vue` (verify exact path before editing)
- `apps/web/app/components/layout/Footer.vue` (verify exact path before editing)
- `apps/web/tests/e2e/report-role-actions.spec.ts` (or dedicated navigation spec)
- `docs/tasks/CUCSUR-UX-032.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-032-web-navigation` | Fix `/member` empty-state service CTA, safe login `redirect` return route, navbar drawer keyboard/Escape/focus/route dismissal, dead `#` footer links, and Playwright E2E | None |

## Acceptance criteria

- [x] Given `/member` has zero services and no active filters, when selecting `Solicitar un servicio` on desktop or narrow layout, then it opens `/member/reports/new-service`.
- [x] Given an anonymous user opens an internal protected URL with query params, when signing in as an authorized role, then login resumes that internal route; external, protocol-relative, auth-loop, or disallowed routes fall back to role home.
- [x] Given the narrow navigation drawer is opened, then the toggle reports `aria-expanded="true"`, `Tab` stays inside the drawer, `Escape` and route changes close it, and focus returns to the toggle on dismissal.
- [x] Given a user inspects the footer across all roles, then no link points to `#` and `Créditos` remains accessible.

## Regression tests

- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`
- `pnpm --filter reportes-web exec playwright test`

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `fix/cucsur-ux-032-web-navigation` | Verified locally (`nuxt build` exit 0; Playwright `report-role-actions.spec.ts` **21/21 passed (24.9s)**). Fixed `/member` empty-state service CTAs (`/member/reports/new-service`), safe internal `redirect` return route in `auth.global.ts` + `login.vue` via `auth-redirect.ts`, `AppNavbar.vue` mobile drawer `aria-expanded` / `role="dialog"` / focus trap / `Escape` focus return / route-change dismissal, and disabled the 6 pending `#` links in `Footer.vue` with `aria-disabled="true"` + `Próximamente` (keeping `Créditos` active). | Pending PR |

## Follow-up tasks

- Successor brief [CUCSUR-UX-033](CUCSUR-UX-033.md) (`Ready`, not started) prepared for the next session.
