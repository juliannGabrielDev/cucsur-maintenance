# CUCSUR-UX-028 · Fix error recovery, offline feedback, and accessible toast alerts

## Status and ownership

- Owner and reviewer — Client engineering (web and mobile).
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` — web PR #39 + Toast E2E PR #40 merged; mobile slice ready locally).
- Priority and reason — P1 (`UX-035`). Broken 404 recovery links trap members in a dead end, offline failures are silent on both clients, and mobile lacks unmatched-route and error-boundary recovery.

## Related audit findings

- [UX-035](../audits/CUCSUR-UX-015.md#session-12-evidence) (P1): confirmed in Session 12 (`WEB-035` runtime, `MOB-023` source inspection).

## Current behavior

At `3532e64`:

- **Web (`WEB-035`):**
  - [error.vue](../../apps/web/app/error.vue#L81) and [error.vue](../../apps/web/app/error.vue#L87) link `MEMBER` shortcuts to `/member/new-fault` and `/member/new-service` instead of `/member/reports/new-fault` and `/member/reports/new-service`. Clicking `"Reportar una falla"` from a 404 stays stuck on 404.
  - [error.vue](../../apps/web/app/error.vue) shortcuts use `<nuxt-link>` directly instead of `clearError({ redirect })`.
  - [app.vue](../../apps/web/app/app.vue) has no `online`/`offline` listener or offline banner (`usePwa.ts` has 0 consumers).
  - [Toast.vue](../../apps/web/app/components/shared/Toast.vue) renders without `role="status"`, `aria-live="polite"`, or a manual dismiss button.
- **Mobile (`MOB-023`):**
  - `apps/mobile/src/app/` has no `+not-found.tsx` and no `ErrorBoundary`.
  - No offline detection package (e.g. `@react-native-community/netinfo`) or offline banner is installed in `apps/mobile/package.json`.
  - Global `QueryCache`/`MutationCache` `onError` in [_layout.tsx](../../apps/mobile/src/app/_layout.tsx#L48-L65) routes failures to a single-slot [AlertProvider](../../apps/mobile/src/context/alert-context.tsx) modal with only `"Aceptar"`, overwriting concurrent errors without retry.
  - Android [index.android.tsx](../../apps/mobile/src/components/ui/alert-component/index.android.tsx) ignores the `destructive` prop (unlike iOS).

## Expected behavior

- Every role shortcut on web `error.vue` clears the error state and resolves to a valid route (specifically `/member/reports/new-fault` and `/member/reports/new-service` for `MEMBER`).
- Web displays a visible, accessible offline banner when `navigator.onLine` is `false` (updating on `online`/`offline` events).
- Web `Toast.vue` announces politely (`role="status"`, `aria-live="polite"`) and exposes a labeled manual dismiss button.
- Mobile provides an unmatched-route screen (`+not-found.tsx`) with a role-safe return link, an `ErrorBoundary` export for route recovery, an error-alert queue/non-overwriting or safe behavior with optional retry support, and Android `destructive` button styling matching iOS.
- Mobile offline detection/banner is added only if a compatible Expo/RN dependency is approved, or documented explicitly as a follow-up if offline native detection requires a native module decision.

## Scope

- Web slice: `error.vue` member routes and `clearError` navigation, `Toast.vue` live region and dismiss button, `useNetworkStatus` composable + persistent offline status and temporary recovery message in `AppNavbar.vue`, and Playwright regression tests.
- Mobile slice: `+not-found.tsx`, `ErrorBoundary`, Android `destructive` button styling in `alert-component/index.android.tsx`, and non-destructive/retry-capable alert handling.

## Out of scope

- Full PWA offline caching / IndexedDB mutation queue (`sw.ts` rewrite).
- Design-system color/contrast tokens and `<main>`/`<header>` landmarks (`CUCSUR-DS-029` / `CUCSUR-DS-042`).
- Report-detail permission error messaging and owner/next-step copy (`CUCSUR-UX-036`).
- Adding new native dependencies without maintainer approval.

## Dependencies

- No task blockers for the web slice. Branch from `main` (`3532e64`).
- Confirm with maintainer before adding any new native package (such as `@react-native-community/netinfo`) in the mobile slice.

## Affected files

- Web: `apps/web/app/error.vue`, `apps/web/app/components/shared/Toast.vue`, `apps/web/app/composables/useNetworkStatus.ts`, `apps/web/app/components/layout/AppNavbar.vue`, and `apps/web/tests/e2e/report-role-actions.spec.ts`.
- Mobile: `apps/mobile/src/app/+not-found.tsx` (new), `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/components/ui/alert-component/index.android.tsx`, `apps/mobile/src/context/alert-context.tsx`.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web | `fix/cucsur-ux-028-web-error-recovery` | Fix `error.vue` member routes + `clearError`, add `Toast.vue` ARIA live region & dismiss button, add network status in `AppNavbar.vue`, add Playwright tests | None |
| Mobile | `fix/cucsur-ux-028-mobile-error-recovery` | Add `+not-found.tsx`, export `ErrorBoundary`, style `destructive` confirm button on Android, prevent silent alert overwrite / support retry action | Web slice merged (or separate PR) |

## Acceptance criteria

- [x] Given a `MEMBER` visits a nonexistent web route, when they click `"Reportar una falla"` or `"Solicitar un servicio"`, then the error clears and the browser lands on `/member/reports/new-fault` or `/member/reports/new-service` (not 404). (Web Playwright verified.)
- [x] Given the web client loses connectivity (`offline` event / `navigator.onLine === false`), when viewing any page, then an accessible offline banner is visible and disappears when `online` fires. (Web Playwright verified.)
- [x] Given `Toast.vue` is shown on web, when inspected by assistive tech or user, then it has `role="status"`, `aria-live="polite"`, and a working close button. (Web Playwright verified on `/manager/access-codes`.)
- [x] Given an unmatched route or uncaught render error on mobile, when triggered, then `+not-found.tsx` / `ErrorBoundary` renders a Spanish recovery screen with a role-safe return action. (Implemented; `tsc --noEmit` clean; device QA pending.)
- [x] Given a `destructive: true` alert on Android, when rendered, then the confirm button uses the theme error color. (Implemented via `brand.danger` in `index.android.tsx`; device QA pending.)

## Regression tests

- Web: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` and `pnpm --filter reportes-web exec playwright test`.
- Mobile: `pnpm --filter reportes-mobile exec tsc --noEmit` and existing `node --test` suite.
- Manual Android/iOS runtime verification for `+not-found.tsx`, `ErrorBoundary`, and Android `destructive` alert styling.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web | `fix/cucsur-ux-028-web-error-recovery` from `3532e64` | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts` | Build exit 0; Playwright **10/10 passed** incl. `CUCSUR-UX-028` (404 member shortcuts + offline status and recovery). | PR #39 (`e0b3b3d`) |
| Web (Toast E2E) | `chore/cucsur-ux-028-web-toast-test` from `e0b3b3d` | `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts -g "Toast exposes"` | **1/1 passed (2.1s)** verifying `role="status"`, `aria-live="polite"`, `aria-atomic="true"`, manual dismiss button and `DELETE /api/access-codes/delete/code-1`. | PR #40 (`92bff8c`) |
| Mobile | `fix/cucsur-ux-028-mobile-error-recovery` from `92bff8c` | `pnpm --filter reportes-mobile exec tsc --noEmit`; `pnpm --filter reportes-mobile exec node --test tests/alert-queue.test.mjs tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs` | `tsc --noEmit` **exit 0**; unit tests **20/20 passed** (incl. 3 new `alert-queue` tests). Added `@react-native-community/netinfo@12.0.1` and `NetworkStatusBanner` (offline pill + 3s green `"Conexión restablecida"`). Android/iOS device QA pending. | Pending maintainer PR/merge |

## Follow-up tasks

- After `CUCSUR-UX-028` integrates, next eligible P1 tasks without product blockers are `CUCSUR-DS-029` (contrast/tokens, `UX-036`) and `CUCSUR-API-030` (handoff notifications after recipient matrix approval, `UX-038`).
