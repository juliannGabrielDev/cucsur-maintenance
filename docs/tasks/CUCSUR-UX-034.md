# CUCSUR-UX-034 · Fault and service submission feedback

## Status and ownership

- Owner and reviewer — Client engineering (`cucsur-web` + `cucsur-mobile`); design and accessibility review.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` — both slices merged on `origin/main`: Web PR #74 `3ab5c11`, Mobile PR #75 `5e5ee1b`; device/live QA open).
- Priority and reason — P2 (`UX-013`, `UX-014`, `UX-015`, `UX-016`). Core report creation UX across all four roles, applying the approved [CUCSUR-DS-019](CUCSUR-DS-019.md) form validation and feedback pattern.

## Related audit findings

- [UX-013](../audits/CUCSUR-UX-015.md#findings-and-acceptance-checks) (P2, `WEB-012`): `ServiceForm.vue` redirected all four roles to the role root (`/member`, `/head`, `/technician`, `/manager`) with no toast instead of `/{prefix}/reports/:id`.
- [UX-014](../audits/CUCSUR-UX-015.md#findings-and-acceptance-checks) (P2, `WEB-011`, `WEB-012`): `FaultForm.vue` (4 sites) and `ServiceForm.vue` (1 site) used blocking `window.alert()`, and retrying after a `/reports/create` failure re-ran `POST /upload` (`uploadCount` 1 → 2).
- [UX-015](../audits/CUCSUR-UX-015.md#findings-and-acceptance-checks) (P2, `WEB-011`, `WEB-012`, `MOB-009`, `MOB-010`): Web `FaultForm` disabled submit until `meta.valid`, `"Otro"` lacked a label and focus, `ServiceForm` had no custom input for `"Otros materiales"`, leaving dirty forms discarded work silently, and Head `/departments/my` HTTP 500 hid the department selector silently. Mobile `new-report-form.tsx` used `mode: 'onChange'`, showed a premature red `"Campos faltantes"` card on mount, disabled submit, used `"Edificio / Aula"` on Services, reset `departmentId` after submit, and lacked an unsaved-changes guard on Manager stack routes.
- [UX-016](../audits/CUCSUR-UX-015.md#findings-and-acceptance-checks) (P2, `WEB-011`, `MOB-009`): Web evidence thumbnails were non-focusable `<img>` elements, the lightbox lacked `role="dialog"`/`aria-modal`/`Escape`/focus return, and `blob:` URLs leaked on unmount. Mobile ignored denied camera/gallery permissions silently, rendered a white-on-white gallery icon in light mode, lacked a close `accessibilityLabel`, and had the typo `"Consideró que..."`.

## Current behavior

At `0cc0912` (`main`):
- **Web (`FaultForm.vue`, `ServiceForm.vue`):** all findings `UX-013`–`UX-016` above reproduce.
- **Mobile (`new-report-form.tsx`, `use-evidence-images.ts`, `evidence-preview.tsx`):** `UX-015` and `UX-016` mobile findings above remain open in source.

## Expected behavior

1. **Confirmation & destination (`UX-013`):** Submitting a valid fault or service request shows an accessible confirmation toast (`Toast.vue` `role="status"`) and navigates to `/{prefix}/reports/${report.id}` on both clients.
2. **Inline/toast errors & zero duplicate uploads (`UX-014`):** Zero `window.alert()` calls on `FaultForm.vue` or `ServiceForm.vue`. Upload/validation/submit failures render inline (`role="alert"`). Retrying `/reports/create` reuses already-uploaded `evidenceIds` without re-uploading images.
3. **Discoverable validation, custom subjects, dirty guard & dept retry (`UX-015`):**
   - Submit buttons remain enabled when invalid (disabled only while submitting/processing); invalid submit focuses the first invalid control.
   - `"Otro"` (`FaultForm`) and `"Otros materiales"` (`ServiceForm`) mount labeled, focused custom text inputs.
   - Failed `/departments/my` fetches for `DEPARTMENT_HEAD` show an inline `role="alert"` error with `Reintentar` instead of silently hiding the selector.
   - Dirty forms guard against accidental departure (`beforeunload` + `onBeforeRouteLeave` on web; navigation guard on mobile Manager stack routes).
   - Mobile removes the premature `"Campos faltantes"` card on untouched mount, switches to `mode: 'onTouched'`/`reValidateMode: 'onChange'`, fixes Service location label, and stops resetting `departmentId` after submit.
4. **Evidence preview a11y, permissions & contrast (`UX-016`):**
   - Web thumbnails are keyboard-activatable `<button>`s opening a `role="dialog"` `aria-modal="true"` lightbox that focuses close, dismisses on `Escape`, returns focus, and revokes `blob:` URLs on unmount.
   - Mobile explains denied camera/gallery permissions inline, themes the gallery button icon for light/dark contrast, adds `accessibilityLabel` on `EvidencePreviewModal` close, and fixes `"Considero que..."`.

## Scope

- Web Slice 1 (`WEB-011`, `WEB-012`): `FaultForm.vue`, `ServiceForm.vue`, and Playwright E2E coverage.
- Mobile Slice 2 (`MOB-009`, `MOB-010`, pending): `new-report-form.tsx`, `use-evidence-images.ts`, `evidence-preview.tsx`, and Node unit tests.

## Out of scope

- Service description requiredness (`CUCSUR-UX-021`, already merged).
- Color contrast token changes (`CUCSUR-DS-029`, deferred).
- API upload/report creation endpoint changes.

## Dependencies

- [CUCSUR-DS-019](CUCSUR-DS-019.md) — **Done** (PR #71, `86ac270`).
- [CUCSUR-UX-021](CUCSUR-UX-021.md) — merged (PR #29 `88ca841`, PR #30 `32db32b`).

## Affected files

- **Web Slice 1:**
  - `apps/web/app/components/reports/FaultForm.vue`
  - `apps/web/app/components/reports/ServiceForm.vue`
  - `apps/web/tests/e2e/submission-feedback.spec.ts`
- **Mobile Slice 2 (pending):**
  - `apps/mobile/src/components/reports/new-report-form.tsx`
  - `apps/mobile/src/hooks/use-evidence-images.ts`
  - `apps/mobile/src/components/reports/evidence-preview.tsx`
  - `apps/mobile/tests/submission-feedback.test.mjs`
- **Docs:** `docs/tasks/CUCSUR-UX-034.md`, `docs/tasks/CUCSUR-UX-020.md`, `docs/tasks/UX_REMEDIATION.md`, `docs/tasks/README.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`.

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Slice 1 · Web | `fix/cucsur-ux-034-web-submission-feedback` | Enabled submit, focus first invalid, labeled/focused `"Otro"` & `"Otros materiales"`, inline error + staged `evidenceIds` reuse (no `alert()`), `ServiceForm` detail redirect + toast, dept 500 inline retry, dirty-form guard, keyboard evidence buttons + dialog lightbox + `blob:` cleanup, Playwright E2E | `CUCSUR-DS-019`, `CUCSUR-UX-021` |
| Slice 2 · Mobile | `fix/cucsur-ux-034-mobile-submission-feedback` | Remove premature missing-fields card, `mode: 'onTouched'`, enabled submit, Service location label, preserve `departmentId` after submit, Manager stack unsaved guard, inline permission-denial guidance, themed gallery icon, preview close `accessibilityLabel`, `"Considero"` typo, unit tests | Slice 1 merged |

## Acceptance criteria

- [ ] Submitting a valid service request on web redirects to `/{prefix}/reports/:id` and displays a polite confirmation toast (`role="status"`).
- [ ] Submitting a fault with an image when `POST /reports/create` fails with `500` shows an inline `role="alert"` error (no `window.alert()`), preserves all fields, and retrying calls `POST /upload` only once (reusing staged `evidenceIds`).
- [ ] Attaching >2 images displays an inline error without `window.alert()`.
- [ ] Primary submit buttons on `FaultForm` and `ServiceForm` are enabled on load and focus the first invalid control on empty submit.
- [ ] Selecting `"Otro"` (`FaultForm`) or `"Otros materiales"` (`ServiceForm`) mounts a labeled and focused custom text input included in the submitted `subject`.
- [ ] Head creation shows an inline `role="alert"` error with `Reintentar` when `/departments/my` fails with `500`.
- [ ] Leaving a dirty creation form triggers a confirmation prompt.
- [ ] Evidence thumbnails are keyboard-focusable `<button>` elements opening a `role="dialog"` `aria-modal="true"` lightbox that closes on `Escape` and returns focus to the thumbnail.
- [ ] Mobile Slice 2 satisfies `UX-015` and `UX-016` on `new-report-form.tsx`, `use-evidence-images.ts`, and `evidence-preview.tsx`.

## Regression tests

- **Web Slice 1:**
  - `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`
  - `pnpm --filter reportes-web exec playwright test tests/e2e/service-description.spec.ts tests/e2e/submission-feedback.spec.ts --workers=1`
- **Mobile Slice 2 (pending):**
  - `pnpm --filter reportes-mobile exec tsc --noEmit`
  - `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`
  - Android & iOS device QA (permissions, themes, keyboard, TalkBack/VoiceOver, preview modal).

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · Web | `fix/cucsur-ux-034-web-submission-feedback` (from `0cc0912`) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`; `playwright test tests/e2e/service-description.spec.ts tests/e2e/submission-feedback.spec.ts --workers=1` | Production build **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1); Playwright **7/7 passed (12.9s)**. Merged via `gh pr view 74`. | PR #74 / `3ab5c11` |
| Slice 2 · Mobile | `fix/cucsur-ux-034-mobile-submission-feedback` (from `3ab5c11`) | `pnpm --filter reportes-mobile exec tsc --noEmit`; `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs` | `tsc --noEmit` **exit 0** (0 diagnostics); Node unit tests **59/59 passed** (incl. 4 new `submission-feedback.test.mjs`). Android/iOS device QA remains open. Merged via `gh pr view 75`. | PR #75 / `5e5ee1b` |

## Follow-up tasks

- After Slice 2 merges, all non-deferred UX remediation tasks are in `Review` (awaiting Android/iOS device QA, live API checks, and screen-reader runs). `CUCSUR-DS-029` (contrast) remains deferred.
- Note: mobile `useCreateReport()` uploads images inside `mutationFn` (staged-`evidenceIds` reuse on mobile retry remains a minor follow-up if needed).
- Keep `UX-013`–`UX-016` open until device QA and live verification pass.
