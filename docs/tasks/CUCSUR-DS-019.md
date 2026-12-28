# CUCSUR-DS-019 · Form validation and feedback pattern

## Status and ownership

- Owner and reviewer — Design systems (`cucsur-web` + `cucsur-mobile`); maintainer sign-off.
- Live status — [UX remediation board](UX_REMEDIATION.md) (`Review` on `docs/cucsur-ds-019-form-feedback-pattern`, awaiting PR/merge; definition task — moves to `Done` upon merge).
- Priority and reason — Definition prerequisite unblocking **`CUCSUR-UX-020`** (`UX-001`, `UX-002` auth sign-in) and **`CUCSUR-UX-034`** (`UX-013`–`UX-016` fault/service submission feedback).

## Related audit findings

- [UX-001](../audits/CUCSUR-UX-015.md#web-001--b01--all-roles) (P2, `WEB-001`, `MOB-001`): Premature email validation on first keystroke (`j`) shifted layout by 12px on web login.
- [UX-002](../audits/CUCSUR-UX-015.md#web-001--b01--all-roles) (P2, `WEB-001`, `MOB-001`): Missing explicit field/error ARIA associations, missing live region for form-level rejection, stale API rejection persisting on edit, and focus remaining on submit button.
- [UX-013](../audits/CUCSUR-UX-015.md#findings-and-acceptance-checks) (P2, `WEB-012`): Service submission redirected to role root without confirmation toast or folio link.
- [UX-014](../audits/CUCSUR-UX-015.md#findings-and-acceptance-checks) (P2, `WEB-011`, `WEB-012`): Native `alert()` blocked error recovery and retrying re-uploaded already-uploaded evidence.
- [UX-015](../audits/CUCSUR-UX-015.md#findings-and-acceptance-checks) (P2, `WEB-011`, `WEB-012`, `MOB-009`, `MOB-010`): Disabled submit (`:disabled="!meta.valid"`) hid missing fields, custom subject inputs lacked labels/focus, partial input was discarded silently, and failed `/departments/my` fetches hid the selector silently.
- [UX-016](../audits/CUCSUR-UX-015.md#findings-and-acceptance-checks) (P2, `WEB-011`, `MOB-009`): Evidence lightbox lacked keyboard/dialog semantics and mobile ignored denied camera/gallery permissions.

## Pattern summary (approved in both design guides)

The normative rules live in:
- **Web:** [apps/web/DESIGN.md](../../apps/web/DESIGN.md#form-validation--feedback-pattern-cucsur-ds-019)
- **Mobile:** [apps/mobile/notes/DESIGN.md](../../apps/mobile/notes/DESIGN.md#5-form-validation--feedback-pattern-cucsur-ds-019)

Core principles shared across both clients:
1. **Timing (neutral first entry):** Keep fields neutral while typing on first visit. Validate on **blur** (touched) or on **submit**. Once a field has shown an error, clear or re-validate it immediately as the user types/corrects it (`reward early, punish late`).
2. **Submit button enabled:** Do **not** disable the primary submit button solely because the form is invalid (`!meta.valid` / `!isValid`). Keep it enabled so users can trigger validation and discover every missing/invalid field. Only disable submit while a request is actively in flight (`isSubmitting` / `loading`).
3. **Focus management:** On failed submit validation, move focus to the **first invalid control** (and scroll it into view on mobile). Never leave keyboard focus stranded on the submit button.
4. **Field-level vs. form-level errors:**
   - **Field-level errors** (format, required, length, server 400 field issue) sit directly beneath the input with explicit association (`aria-invalid="true"`, `aria-describedby="<id>-error"`, `role="alert"` on web; `accessibilityRole="alert"` on `Input.Error` on mobile).
   - **Form-level errors** (401 invalid credentials, 403 denied, 409 conflict, 500 server failure, network loss) render inside a dedicated banner above the submit actions (`role="alert"` / `accessibilityRole="alert"`), never via `window.alert()`.
5. **Stale error clearing & input preservation:** Editing any field clears stale form-level rejection banners (e.g. wrong password on login). Rejected submissions always preserve user input and already-uploaded evidence IDs across retries (no duplicate uploads).
6. **Layout stability:** Reserve space or avoid jumping critical adjacent controls when avoidable; never stack red summary cards on initial untouched mount.
7. **Confirmation & recovery:** Successful creation navigates to the created entity (`/{prefix}/reports/:id`) and shows an accessible confirmation notice (`Toast.vue` `role="status"` on web; subtle confirmation or detail arrival on mobile). Unsaved dirty forms warn before discarding work on navigation/back. Dependent lookups (e.g. `/departments/my`) render an inline error + `Reintentar` when loading fails instead of hiding the field silently.

## Scope

- Documentation and design-system specification across `apps/web/DESIGN.md` and `apps/mobile/notes/DESIGN.md`.

## Out of scope

- Application code changes (implemented in `CUCSUR-UX-020` and `CUCSUR-UX-034`).
- Color contrast token changes (`CUCSUR-DS-029`, deferred).

## Acceptance criteria

- [x] `apps/web/DESIGN.md` defines validation timing, enabled-submit rule, focus management, field-level vs. form-level errors, ARIA associations, stale-error clearing, input/evidence preservation, confirmation, and web concrete examples (sign-in + fault/service creation).
- [x] `apps/mobile/notes/DESIGN.md` defines the same contract tailored to React Hook Form, `Input.Error`, `accessibilityRole="alert"`, scroll-to-first-error, haptics, and mobile concrete examples (sign-in + `new-report-form`).
- [x] Unblocks `CUCSUR-UX-020` and `CUCSUR-UX-034` on the UX remediation board.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Docs | `docs/cucsur-ds-019-form-feedback-pattern` (from `c38e8fd`) | `git -c core.whitespace=cr-at-eol diff --check` | Documentation-only change; no app suites required. | Pending PR |

## Follow-up tasks

- Unblocked after `CUCSUR-DS-019` merges: **`CUCSUR-UX-020`** (auth sign-in) and **`CUCSUR-UX-034`** (submission feedback).
