# CUCSUR-WEB-041 · Web notifications inbox error recovery and accessible actions

## Status and ownership

- Owner and reviewer — Web engineering (`cucsur-web`), reviewed by `cucsur-reviewer` and `cucsur-qa`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Active` locally, ready for PR).
- Priority and reason — P2 (`UX-034`). On HTTP 500, `NotificationsView.vue` ignores its `error` ref and renders the empty state without retry; per-card actions are hidden behind right-click `@contextmenu` only; failed mutations are swallowed; and the navbar bell shows no unread badge.

## Related audit findings

- [UX-034](../audits/CUCSUR-UX-015.md#findings-and-acceptance-checks) (P2): confirmed in Session 11.
- Unblocked by [CUCSUR-API-030](CUCSUR-API-030.md) (PR #42 `557f1dc`, PR #43 `b191f87`).

## Current behavior

On `main` (`3305c73`):
- `NotificationsView.vue` never renders `error` in its template, showing `NotificationsEmptyState` (`"Todo bajo control."`) when `GET /notifications` fails with HTTP 500 or offline.
- `NotificationCard.vue` nests all card content in `<nuxt-link>` and hides `Marcar como leída` and `Eliminar` behind right-click `@contextmenu` only (inoperable on touch and keyboard).
- Failed `markAsRead`, `deleteNotification`, `markAllAsRead`, and `deleteAllNotifications` calls only log to `console.error`.
- `AppNavbar.vue` renders a bell link without an unread count badge.

## Expected behavior

- Failed loads render `ErrorState` (`role="alert"` + `Reintentar`) while keeping the `Notificaciones` heading visible.
- `NotificationCard.vue` uses `<article>` without nested interactive elements and exposes visible, keyboard-focusable, touch-accessible `Marcar como leída` (when unread) and `Eliminar` buttons alongside `"Ver detalles"` (or `"Aviso del sistema"` for `reportId: null`). Desktop right-click `@contextmenu` continues working.
- Failed mutations notify the user via global `useToast()` without faking success.
- `AppNavbar.vue` fetches `unreadCount` when authenticated and renders an accessible badge (`99+` cap) on the bell link when `unreadCount > 0`.

## Scope

- `apps/web/app/components/notifications/NotificationCard.vue`
- `apps/web/app/components/notifications/NotificationsView.vue`
- `apps/web/app/components/layout/AppNavbar.vue`
- Playwright E2E regression tests in `apps/web/tests/e2e/report-role-actions.spec.ts`

## Out of scope

- Role-aware push click routing in `apps/web/app/service-worker/sw.ts` (requires aligning backend `NotificationsService.create()` push payload URLs first, currently hardcoded to `/technician/reports/...`).
- Native mobile inbox (completed in [CUCSUR-MOB-031](CUCSUR-MOB-031.md), PR #44 `3305c73`).

## Dependencies

- `CUCSUR-API-030` merged on `origin/main` (PR #42 `557f1dc`, PR #43 `b191f87`).

## Affected files

- `apps/web/app/components/notifications/NotificationCard.vue`
- `apps/web/app/components/notifications/NotificationsView.vue`
- `apps/web/app/components/layout/AppNavbar.vue`
- `apps/web/tests/e2e/report-role-actions.spec.ts`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web inbox | `feat/cucsur-web-041-web-inbox` | Render `ErrorState` + retry, add visible accessible card buttons, toast mutation errors, add navbar unread badge, and Playwright E2E | None (`CUCSUR-API-030` merged) |

## Acceptance criteria

- [ ] Given `GET /notifications` returns HTTP 500, when viewing `/{role}/notifications`, then `ErrorState` (`role="alert"`) with `Reintentar` is shown instead of `"Todo bajo control."`, and retrying recovers cleanly.
- [ ] Given an unread notification is displayed, when using click/touch/keyboard without right-click, then `Marcar como leída` and `Eliminar` buttons are visible and operable.
- [ ] Given a notification has `reportId: null`, then `"Aviso del sistema"` is shown instead of a misleading `"Ver detalles"` link.
- [ ] Given a read/delete/clear mutation fails with HTTP 500, then a toast message informs the user and local state stays unchanged.
- [ ] Given `GET /notifications/unread-count` returns `> 0`, then the navbar bell shows the unread badge and updates after reading/deleting notifications.

## Regression tests

- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web inbox | `feat/cucsur-web-041-web-inbox` (from `3305c73`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`, `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts` | Build exit 0, Playwright **13/13 passed (16.4s)** covering HTTP 500 `ErrorState` + retry, navbar unread badge (`2` → `1` → hidden), `Aviso del sistema` on `reportId: null`, visible card buttons, and toast on failed mutation. | Pending PR |

## Follow-up tasks

- Align backend Web Push `url` payload per role so `sw.ts` can stop hardcoding `/member/...`.
