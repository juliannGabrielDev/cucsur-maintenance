# CUCSUR-MOB-031 · Native notifications inbox for all roles

## Status and ownership

- Owner and reviewer — Mobile engineering (`cucsur-mobile`), reviewed by `cucsur-reviewer` and `cucsur-qa`.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Ready`, unblocked by `CUCSUR-API-030` PR #42 `557f1dc` & PR #43 `b191f87`).
- Priority and reason — P1 (`UX-032`). Three of the four mobile roles (`MEMBER`, `DEPARTMENT_HEAD`, `MANAGER`) see a blank title-only notifications screen, and `TECHNICIAN` ignores load errors while lacking mark-as-read, delete and clear-all mutations.

## Related audit findings

- [UX-032](../audits/CUCSUR-UX-015.md#session-11-evidence) (P1): confirmed in Session 11.
- Unblocked by [CUCSUR-API-030](CUCSUR-API-030.md) (PR #42 `557f1dc` & PR #43 `b191f87`).

## Current behavior

On `main` (`b191f87`):
- `apps/mobile/src/app/(member)/notifications.tsx`, `(head)/notifications.tsx`, and `(manager)/notifications.tsx` are 21-line stubs rendering only `"Notificaciones"`.
- `apps/mobile/src/app/(technician)/notifications.tsx` fetches paginated notifications via `useNotifications({ page, limit: 10 })`, but ignores `isError` (rendering `"Todo bajo control."` on HTTP 500 or network failure) and hardcodes `/(technician)/(tabs)` in its empty-state button.
- `apps/mobile/src/hooks/use-notifications.ts` exposes only `useNotifications` (no unread count, mark-as-read, mark-all-as-read, delete-one, or delete-all mutations).
- `apps/mobile/src/components/notifications/notification-card.tsx` navigates to `/reports/${notification.reportId}` without marking the notification as read, and exposes no per-card actions or dark-mode-safe tag colors.

## Expected behavior

- All four roles (`MEMBER`, `DEPARTMENT_HEAD`, `MANAGER`, `TECHNICIAN`) share a single reusable native inbox component rendered inside each role's `notifications.tsx` route, with a role-safe home button on empty state.
- Failed loads render `ErrorState` with a retry action (never `"Todo bajo control."`).
- Users can mark individual notifications as read (also automatically on tap before opening authorized report detail), mark all as read, delete one notification, and clear all notifications (with confirmation).
- Unread badge/count stays synchronized after mutations (`invalidateQueries` on `notificationKeys.all`).
- Notifications with `reportId: null` (such as displaced-technician reassignment notices from `CUCSUR-API-030`) show as `SISTEMA` without navigating to a broken `/reports/null` route.
- Live API contract endpoints verified in `apps/api/src/modules/notifications/notifications.controller.ts`: `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `DELETE /notifications/:id`, `DELETE /notifications/all`.

## Scope

- Extract reusable `NotificationsInboxScreen` (or `apps/mobile/src/components/screens/notifications-inbox.tsx`) wired into all four role routes: `(member)`, `(head)`, `(manager)`, `(technician)`.
- Expand `apps/mobile/src/hooks/use-notifications.ts` with unread count query and read/delete/clear-all mutations with cache invalidation and error handling.
- Update `apps/mobile/src/components/notifications/notification-card.tsx` for mark-as-read on tap, explicit accessible actions (read / delete), and theme-aware `SISTEMA`/`REPORTE` tag colors in light and dark mode.
- Add pure unit tests (e.g. role-safe navigation/action helper or notification mutation/error helpers) under `apps/mobile/tests/`.

## Out of scope

- Web notification inbox (`CUCSUR-WEB-041`).
- Real-time Socket.IO subscription and native Expo Push token registration (track separately once push credentials/decisions are finalized; do not block the P1 REST inbox).
- Backend notification emission changes (completed in `CUCSUR-API-030`).

## Dependencies

- `CUCSUR-API-030` merged on `origin/main` (PR #42 `557f1dc`, PR #43 `b191f87`).
- No blockers. Branch from `main` (`b191f87`).

## Affected files

- `apps/mobile/src/hooks/use-notifications.ts`
- `apps/mobile/src/components/notifications/notification-card.tsx`
- `apps/mobile/src/components/screens/notifications-inbox.tsx` (new shared component)
- `apps/mobile/src/app/(member)/notifications.tsx`
- `apps/mobile/src/app/(head)/notifications.tsx`
- `apps/mobile/src/app/(manager)/notifications.tsx`
- `apps/mobile/src/app/(technician)/notifications.tsx`
- `apps/mobile/src/types/notification.types.ts` (if unread-count / mutation response types are added)
- `apps/mobile/tests/` (new unit tests for pure helpers)

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Mobile inbox + mutations | `feat/cucsur-mob-031-native-inbox` | Expand `use-notifications.ts`, build shared `NotificationsInboxScreen`, wire all 4 role routes, handle `isError` retry, add unit tests | None (`CUCSUR-API-030` merged) |

## Acceptance criteria

- [ ] Given any role (`MEMBER`, `DEPARTMENT_HEAD`, `MANAGER`, `TECHNICIAN`) opens the bell/notifications screen, then their authorized notifications load with pagination and pull-to-refresh.
- [ ] Given `GET /notifications` returns HTTP `500` or fails offline, then `ErrorState` with a working `Reintentar` button is shown instead of `"Todo bajo control."`.
- [ ] Given an unread notification with a `reportId` is tapped, then it marks as read and opens the role-scoped report detail.
- [ ] Given a displaced-technician notification with `reportId: null` is tapped, then it can be marked as read without navigating to a broken route.
- [ ] Given the user taps mark-all-as-read, delete-one, or clear-all (with confirmation), then the API is called, the list and unread count refresh, and mutation failures surface an alert/error without faking success.
- [ ] Given the inbox is empty for a given role, then the empty-state button navigates to that role's own home tab.

## Regression tests

- `pnpm --filter reportes-mobile exec tsc --noEmit` (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` (all passing).
- Android/iOS device QA (documented as open until run on emulator/device): verify all four roles in light and dark mode, pull-to-refresh, failed load recovery, tap-to-open, read/delete/clear-all, and displaced-technician `reportId: null` items.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Mobile inbox | `feat/cucsur-mob-031-native-inbox` (from `b191f87`) | `pnpm --filter reportes-mobile exec tsc --noEmit`, `pnpm --filter reportes-mobile exec node --test tests/notifications.test.mjs ...` | `tsc --noEmit` exit 0 (0 diagnostics); **27/27 unit tests passed**. Android/iOS device QA pending. | Pending PR |

## Follow-up tasks

- After `CUCSUR-MOB-031`, the next unblocked notification task is `CUCSUR-WEB-041` (`UX-034`, web inbox error/retry and keyboard/touch actions).
