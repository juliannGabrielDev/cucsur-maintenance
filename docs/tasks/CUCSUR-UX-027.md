# CUCSUR-UX-027 · Preserve edits and surface errors on profile and avatar saves

## Status and ownership

- Owner and reviewer — Client engineering (web and mobile).
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Active` — web + mobile).
- Priority and reason — P1 (`UX-033`). Silently exiting edit mode and swallowing HTTP 500 errors on profile/avatar updates causes users to lose edits and falsely believe changes persisted.

## Related audit findings

- [UX-033](../audits/CUCSUR-UX-015.md#session-11-evidence) (P1): confirmed in Session 11.

## Current behavior

At `c58f362`:

- **Web (`WEB-010` / `apps/web/app/components/shared/UserProfile.vue`):**
  - `saveProfile` catches errors with `console.error` and still sets `isEditing.value = false`, losing input silently.
  - `handleAvatarSave` swallows API errors with no user-visible feedback.
  - Camera button lacks `aria-label`.
- **Mobile (`MOB-008` / `apps/mobile/src/components/screens/my-profile.tsx`):**
  - `handleSaveAvatar` mutates local `avatarConfig` before API confirmation without rollback on failure.
  - Profile/avatar mutation failures lack inline error alerts in the form.
  - Unthemed dark-mode icons (`business-outline`, `calendar-outline`, `person-outline`) lack theme colors.
  - Technician specialty tags render icon-only without labels.

## Expected behavior

- Rejected profile saves keep edit mode open, preserve typed inputs, and display an accessible error message.
- Failed avatar updates do not silently pretend to succeed; mobile retains the previous avatar until confirmed.
- Camera button on web has `aria-label="Cambiar avatar"`.
- Mobile profile icons use semantic theme colors and technician specialty tags show text labels.

## Scope

- Web `UserProfile.vue` error retention, saving state, avatar error alert, camera `aria-label` and `text-on-surface-variant` typo fix.
- Mobile `my-profile.tsx` avatar rollback on error, inline profile/avatar error alerts, themed icons and labeled technician specialty tags.
- Playwright regression test for web profile save HTTP 500 retention and recovery.

## Out of scope

- Manual theme selector and push notification settings on mobile (`CUCSUR-UX-027` focuses on save integrity, dark-mode icons, and specialty labels; push/theme controls require product scoping).

## Dependencies

- No task blockers. Branch `fix/cucsur-ux-027-profile-saves` created from `bad99eb` (after `CUCSUR-WEB-025` PR #37).

## Affected files

- Web: `apps/web/app/components/shared/UserProfile.vue` and `apps/web/tests/e2e/report-role-actions.spec.ts`.
- Mobile: `apps/mobile/src/components/screens/my-profile.tsx`.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Web + Mobile | `fix/cucsur-ux-027-profile-saves` | Retain edit mode + inline errors on save/avatar failure on both clients, theme mobile icons, label specialty tags, add Playwright test | `CUCSUR-WEB-025` integrated |

## Acceptance criteria

- [x] Given `PATCH /users/me/edit` returns HTTP 500 on web, when the user clicks `Guardar`, then edit mode stays open, typed input is preserved, and an alert error message is displayed. (Web Playwright verified.)
- [x] Given `PATCH /users/me/avatar` returns HTTP 500 on web or mobile, when saving an avatar, then an error alert is shown and the confirmed avatar is preserved. (Implemented on both clients; device QA pending.)
- [x] Given a Technician views mobile profile, when inspecting specialty tags and account icons, then labels are visible and icons use theme colors. (`tsc`-clean; Android/iOS dark-mode runtime pending.)

## Regression tests

- From root: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`, `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`, `pnpm --filter reportes-mobile exec tsc --noEmit`, mobile unit tests, `git -c core.whitespace=cr-at-eol diff --check`.
- Manual Android/iOS dark-mode checks when devices are attached.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Web + Mobile | `fix/cucsur-ux-027-profile-saves` from `bad99eb` | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`; `pnpm --filter reportes-mobile exec tsc --noEmit`; `node --test` (17 mobile tests) | Web build exit 0; Playwright **9/9 passed (8.7s)** incl. `CUCSUR-UX-027` (HTTP 500 retains edit mode/input and retries to success); mobile `tsc --noEmit` **exit 0**; mobile unit tests **17/17 passed**. Android/iOS dark-mode device QA and live API run pending. | Pending maintainer push/PR/merge |

## Follow-up tasks

- Next eligible P1 task after `CUCSUR-UX-027`: `CUCSUR-UX-028` (`UX-035`, error recovery).
