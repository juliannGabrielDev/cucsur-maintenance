# Next session

CUCSUR-MOB-031 · [Native notifications inbox for all roles](tasks/CUCSUR-MOB-031.md) (`Ready`, unblocked by `CUCSUR-API-030`) from `main` at `b191f87`. `CUCSUR-API-030` PR #42 (`557f1dc`) and PR #43 (`b191f87`) are merged on `origin/main`. `CUCSUR-DS-029` remains deferred.

The [board](tasks/UX_REMEDIATION.md) tracks 27 tasks and 39 open findings (`Ready`: 2, `Review`: 8, `Planned`: 17).

## Fresh chat prompt

    Read AGENTS.md and check Git on main (b191f87+). Start CUCSUR-MOB-031 on feat/cucsur-mob-031-native-inbox following docs/tasks/CUCSUR-MOB-031.md:
    verify the exact notification endpoints in apps/api/src/modules/notifications/notifications.controller.ts, expand apps/mobile/src/hooks/use-notifications.ts with unread count and read/delete/clear-all mutations,
    build a shared NotificationsInboxScreen wired into all four role routes with ErrorState retry and role-safe navigation, and add unit tests.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
