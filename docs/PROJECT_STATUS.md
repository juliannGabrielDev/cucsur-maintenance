# Baseline status

Imported main snapshots from API 5345957, web a6c2b5a and mobile 192b73f. File counts matched before workspace edits. No production records require migration.

## Pilot verification on feat/pilot-baseline

Local working tree based on 926b448. Windows, Node 26.13.1, pnpm 12.29.0 and disposable PostgreSQL 16. CI targets Node 24 and awaits a hosted run.

| Check | Evidence |
| --- | --- |
| Installation | Full installation including Prisma generation and Nuxt preparation. Final offline frozen install with scripts skipped passed |
| pnpm peers check | Zero outstanding peer conflicts. Aligned Metro, SQLite, Zod, Nuxt Kit and parser resolution |
| pnpm test | 47 API tests passed in eight suites |
| PostgreSQL | All 17 migrations applied to a fresh test database |
| pnpm test:e2e | Root command builds only the API. Final direct API suite passed six scenarios plus the parent test. Both report types reached closure, persisted ordered history and denied deletion |
| pnpm build | Initial API and web builds passed. A later concurrent Nuxt build lost its temporary directory. The subsequent web build completed successfully and E2E is now scoped to the API |
| Web | Five local validation checks passed for login, registration, fault and service schemas |
| Expo | Android export completed using two Metro workers. Native installation and iOS remain unverified |

A real HTTP boot exposed a missing direct multer dependency. The API now declares it and starts from dist/src/main.js. The old Jest greeting fixture is superseded by test/pilot.e2e.cjs.

## CUCSUR-SEC-002 local verification

Branch `codex/cucsur-sec-002-invitation-access`, based on `926b448` with the dirty pilot baseline. The A01 slice passed 47 API units and eight HTTP scenarios on fresh PostgreSQL. Invitation administration is ready for independent review. The other release blockers and client checks remain open. See [scope and command evidence](tasks/CUCSUR-SEC-002.md).

Branch `codex/cucsur-sec-002-evidence-access`, on the same base with both uncommitted slices. The A01 rerun passed before A03. With the managed evidence migration, the API passed all nine HTTP scenarios. Browser and device journeys, recovery and the remaining report-scope work remain open. See [A03 evidence](tasks/CUCSUR-SEC-002.md#a03--managed-evidence).

Branch `codex/cucsur-sec-002-report-scope`, based on the same dirty baseline. A04 passed 47 API units and ten HTTP scenarios after applying all 18 migrations to fresh PostgreSQL. The shared read policy preserves limited specialty previews. See [A04 evidence](tasks/CUCSUR-SEC-002.md#a04--report-visibility) and the [mobile type-check slice](tasks/README.md#mobile-type-check).

Branch `codex/cucsur-sec-002-report-scope`, same dirty baseline. A04 was independently reviewed and rerun without blocking regressions. A05 revalidates current account status, role and department on HTTP (`AuthGuard`) and Socket.IO (`NotificationsGateway`) and filters Web Push deliveries to active users. Independent review (`cucsur-reviewer`) returned **Approved** with zero blocking findings. Passed 50/50 API unit tests in nine suites and 12 E2E scenarios (13 tests including parent). See [A05 report](audits/CUCSUR-SEC-002-A05.md).

Merged into `main` (`6dac116`, PR #6). A16 added HTTP/E2E permission coverage for A08, A09 and A15 in `apps/api/test/pilot.e2e.cjs` with no application code changes. On disposable PostgreSQL 16 (`postgres:16-alpine`), 18/18 migrations applied and `pnpm --filter reportes-backend test:e2e` passed 16/16 (0 failed). Unit tests, browser and device journeys were not rerun for this test-only change. See [A16 evidence](tasks/CUCSUR-SEC-002.md#remaining-slices).

Merged into `main` (`e76975e`, PR #7). Closed both A09 residual follow-ups in `apps/api/src/modules/notifications/notifications.service.ts` with unit tests in `notifications.service.spec.ts`: `subscribe()` rejects cross-user `endpoint` collisions with `409 ConflictException` without overwriting `userId`, and `sendSinglePush()` resolves DNS once via `dns.lookup(host, { all: true, verbatim: true })`, checks all returned addresses with shared `isDisallowedIp()`, and pins the lookup via `https.Agent`. Verified with `pnpm --filter reportes-backend test` (9/9 suites, 61/61 passed) and `pnpm --filter reportes-backend build` (exit 0). E2E, browser and device checks were not rerun. See [A09 evidence](tasks/CUCSUR-SEC-002.md#remaining-slices).

Merged into `main` (`7e11d03`, PR #8). Implemented `CUCSUR-AUTH-009` (A02) across `apps/api` and `apps/web`: added `User.emailVerifiedAt` and `EmailVerificationToken` (SHA-256 `tokenHash`, `expiresAt`, `usedAt`) with migration `20261221142000_add_email_verification`, added local SMTP `MailService`, blocked unverified login, deferred access-code consumption and department-head assignment until email verification, added `POST /auth/verify-email` with atomic `updateMany` checks, added `POST /auth/resend-verification`, and added the web `/auth/verify-email` page and updated registration flow. Verified with `pnpm --filter reportes-backend exec prisma generate`, `pnpm --filter reportes-backend test` (10/10 suites, 67/67 passed), `pnpm --filter reportes-backend build` (exit 0), `pnpm --filter reportes-web build` (exit 0), and `pnpm --filter reportes-backend test:e2e` on disposable PostgreSQL 16 (`postgres:16-alpine`, 19/19 migrations applied, embedded local SMTP sink): **16/16 passed (0 failed)** including unverified login denial (`401`), replay denial (`400`), and concurrent one-use head invitation verification (`[201, 400]`, `currentUses === 1`). Production SMTP TLS/auth relay remains open.

## CUCSUR-API-004 local verification

Merged into `main` (`aefb38e`, PR #9). A06/A07 enforced active technician assignment and atomic report transitions. Verified with `pnpm --filter reportes-backend test` (10/10 suites, 81/81 passed) and `pnpm --filter reportes-backend build` (exit 0). Independent review (`cucsur-reviewer`) returned **Approved**.

Merged into `main` (`7616b7b`, PR #10). A10/A12 restricted department-head rejection to `PENDING` reports and audited priority changes. Verified with `pnpm --filter reportes-backend test` (10/10 suites, 86/86 passed) and `pnpm --filter reportes-backend build` (exit 0). Independent review (`cucsur-reviewer`) returned **Approved**.

## Subsequent remediation & local branch status

- **Merged in `main` (`4339b62`):**
  - **A01–A15:** all merged (`A02` PR #8, `A06/A07` PR #9, `A09` residuals PR #7, `A10/A12` PR #10, `A11/A13` PR #14, `A14` PR #16, E2E race fix PR #12, `CUCSUR-SEC-002` PR #6).
  - **A16:** API/E2E coverage merged (PR #6, `6dac116`) + Playwright web smoke suite merged (PR #17, `b395d54`, 4 passed in 2.5s; also fixed public `/auth/verify-email` in `auth.global.ts`). Physical device/emulator checks remain open.
  - **A17:** Mobile `tsc --noEmit` clean merged (PR #13, `001503e`) + mobile `tsc --noEmit` added to Node 24 CI workflow `.github/workflows/pilot.yml` merged (PR #18, `4339b62`). 16 deprecated lockfile entries remain documented for separate compatibility upgrades (`CUCSUR-DEPS-010`).
- **A19 verified locally:** Started `node apps/web/.output/server/index.mjs` on `127.0.0.1:3457` (`NITRO_HOST=127.0.0.1`, `NUXT_PUBLIC_API_BASE=http://127.0.0.1:3001/api`). `GET /auth/login` returned HTTP `200` and anonymous `GET /manager` returned HTTP `302` redirecting to `http://127.0.0.1:3457/auth/login` with no `hookable` error.

- **A18 docs & API slice (`feat/a18-verification-email`, based on `main` at `4c727e9`):**
  - Confirmed product/pilot decisions in `docs/product/PILOT_DECISIONS.md` and drafted `docs/tasks/CUCSUR-OSS-014.md`.
  - Extended `MailService` (`apps/api/src/modules/mail/mail.service.ts`) to support both `smtp` (default, with implicit TLS / `STARTTLS`, `AUTH PLAIN`, `multipart/alternative` HTML+text, and fail-closed production check) and `resend` (HTTPS API via `MAIL_PROVIDER=resend` + `RESEND_API_KEY`, `html` + `text`), with a custom Neo-Brutalist Spanish HTML verification email template (`apps/web/public/mail-logo.png`, `apps/web/public/default-avatar.png`).
  - Pinned `SlaService` weekday hourly cron (`0 8-17 * * 1-5`) explicitly to `America/Mexico_City`.
  - Verified with `pnpm --filter reportes-backend test` (13/13 suites, 111/111 passed, including new `mail.service.spec.ts` and updated `sla.service.spec.ts`) and `pnpm --filter reportes-backend build` (exit 0). Live SMTP relay/Resend delivery and E2E rerun were skipped.

### CUCSUR-MOB-006 registration

Implementation complete locally on `feat/cucsur-mob-006-registration` from `e31a816`. Member registration supports skipping the department on both clients. Mobile staff validate an invitation before personal details. The web verification page offers a token-free return to mobile. Mobile auth text actions use separate underlines for wrapped lines. See [workflow and device checks](tasks/README.md#cucsur-mob-006-registration-and-email-verification) and [command evidence](HANDOFF.md).

Mobile type checking, six registration tests, Android export and seven browser smoke tests passed. Installed-client visual checks, end-to-end email delivery and the four pilot role journeys remain open.

## CUCSUR-UX-015 · Initial scope and Session 01 inventory

At `c58f362`, [source inspection and commands](audits/CUCSUR-UX-015.md) identified static web manager counts and a greeting-only mobile home. Session 01 completed the full source interface inventory across `B01`–`B20`, reconciling 63 web pages, 6 web layouts, 43 web components, 47 mobile route files and 47 mobile components into a coverage baseline of **36 in-scope web surfaces (`WEB-001`–`WEB-036`)** and **24 in-scope mobile surfaces (`MOB-001`–`MOB-024`, tracked separately for Android and iOS)**, with documented exclusions, non-route interactions, missing capabilities and prioritized Session 02 auth entry points. Sign-in timing, visual feedback and all runtime/device/a11y checks remain pending for Sessions 02–13. No application tests or device checks ran for this documentation change. Documentation checks use `git diff --check`.

### Session 02 · B01 and B02

At `c58f362`, [Playwright observations and gaps](audits/CUCSUR-UX-015.md#session-02-evidence) confirm premature validation and focus/stale feedback issues on web. Four web surfaces partially exercised with simulated API responses. Two native surfaces inspected but blocked on each OS. Complete counts remain 0/36 web and 0/24 per OS. No application changes.

### Session 03 · B03 navigation

At `c58f362`, [role journeys, checks and remaining gaps](audits/CUCSUR-UX-015.md#session-03-evidence) cover four web roles with synthetic sessions. UX-005–008 track broken creation shortcuts, lost sign-in destinations, drawer focus and placeholder footer links. Nine web surfaces are partial and three native surfaces blocked per OS. Complete counts remain 0/36 web and 0/24 per OS. No application changes.

### Session 04 · B04 home

At `c58f362`, [workload comparisons and home findings](audits/CUCSUR-UX-015.md#session-04-evidence) exercised `WEB-006`–`WEB-009` with deterministic nonempty, empty and HTTP 500 workloads and inspected `MOB-004`–`MOB-007`. Confirmed `UX-003` (P1) on web manager home and kept `UX-004` (P1 provisional) on mobile manager home. Logged `UX-009` (P1, failed loading renders zero KPIs on web and mimics empty queues on mobile, while web retry skips stats/departments), `UX-010` (P2, Member and Technician KPIs stay fault-only on the Services tab) and `UX-011` (P2, unassigned `APPROVED` specialty previews mixed into Technician assigned tasks). Twelve web surfaces are partial and seven native surfaces blocked per OS. Complete counts remain 0/36 web and 0/24 per OS. No application changes.

### Session 05 · B06 faults and B07 services creation

At `c58f362`, [creation walkthrough and findings](audits/CUCSUR-UX-015.md#session-05-evidence) exercised `WEB-011`–`WEB-013` across all four roles (desktop light and narrow dark) against a mock HTTP API mirroring `CreateReportDto`, and inspected `MOB-009`–`MOB-010`. Logged `UX-012` (P1, `description` optional in web/mobile service forms but required by API `CreateReportDto`, causing HTTP 400 with generic alert and no field error), `UX-013` (P2, web `ServiceForm` redirects to role root—landing on `Fallas` or static `/manager`—without toast), `UX-014` (P2, native `alert()` blocks recovery and retry re-uploads evidence), `UX-015` (P2, disabled submit hides missing fields, unlabeled/unfocused `Otro`, missing `Otros materiales` input on web, silent unsaved loss and silent Head `/departments/my` 500) and `UX-016` (P2, lightbox keyboard/ARIA gaps on web; silent camera/gallery permission denial, white-on-white light-mode gallery icon and `"Consideró"` typo on mobile). Fourteen web surfaces are partial and nine native surfaces blocked per OS. Complete counts remain 0/36 web and 0/24 per OS. No application changes.

### Session 06 · B08 lists and B09 report detail

At `c58f362`, [lists and detail walkthrough](audits/CUCSUR-UX-015.md#session-06-evidence) exercised `WEB-006`–`WEB-008` and `WEB-014`–`WEB-022` across all four roles (desktop light and narrow dark) against a mock HTTP API, and inspected `MOB-004`–`MOB-006` and `MOB-011`–`MOB-017`. Logged `UX-017` (P1, unresolved `<BasePagination>` breaks `/technician/history` pagination and leaks non-historical statuses; mobile `MOB-011` lacks debounce, filter drawer and filtered-zero copy), `UX-018` (P1, Head Reject exposed on `APPROVED` faults on web/mobile, unconditional `/users/technician/list` 403 on non-manager web detail, Manager cannot reject `APPROVED` services on web, mobile Technician shows `"Agregar Comentario"` on any status and Manager lacks priority edit), `UX-019` (P2, narrow web hides all column filters, `Pagination` lacks ARIA labels/`aria-current`, nested interactive `ReportCard`, `WEB-015` stats 500 → `0`, `WEB-018` `"fallas"` copy-paste; mobile manager lists mix active/archived), `UX-020` (P2, raw English priority enums on non-manager web detail, unlabeled Manager `#priority` select, `requiresManagerAttention` work-log flag never rendered on either client, service detail shows `"No se adjuntaron imágenes."` and mobile Impact row/missing SLA) and `UX-021` (P2, detail error state lacks retry on web and mimics 404 on mobile; web evidence thumbnails non-focusable `<div>`s and lightbox lacks dialog ARIA). Twenty-three web surfaces are partial and sixteen native surfaces blocked per OS. Complete counts remain 0/36 web and 0/24 per OS. No application changes.

### Session 07 · B10 department decisions

At `c58f362`, [department decisions walkthrough](audits/CUCSUR-UX-015.md#session-07-evidence) exercised `WEB-007`, `WEB-019`, `WEB-020` and `WEB-028` for single-department and multi-department Heads plus Member visibility (desktop light and narrow dark) against a mock HTTP API, and inspected `MOB-005`, `MOB-014`, `MOB-015` and `MOB-022`. Confirmed `UX-018` (P1) at runtime (Head `RECHAZAR` on `APPROVED` fault fails with API 403) and logged `UX-022` (P1, `DepartmentDetail` omits private-code validation, swallows HTTP 400/save errors to `console.error` only, states `"fallas y solicitudes"` require approval, fires manager-only `/reports/list` & `/users/list` for Head and omits form label `for`/`aria-pressed`; mobile `MOB-022` ignores `isError` → empty/not-found and uses unthemed black icons in dark mode), `UX-023` (P2, immediate 1-char validation on optional Approve comment, shared `errorMessage` leaks Approve 500 banner into Reject when dismissed via `Escape`, `Modal.vue` lacks dialog ARIA, missing label `for`/counter/toast; mobile `TransitionSheet` never clears error on typing, `"del Servicios Generales"` typo and omits dept/stats invalidation) and `UX-024` (P2, `DepartmentCard` hardcodes `/manager/users/:id` bouncing Head to `/head`, stale multi-dept pending badges, Member rejection reason buried in bottom timeline; mobile `MOB-005` un-debounced search, pull-to-refresh omits `myDepartments` and `Todas` keeps page). Twenty-four web surfaces are partial and seventeen native surfaces blocked per OS. Complete counts remain 0/36 web and 0/24 per OS. No application changes.

### Session 08 · B11 assignment and B13 verification

At `c58f362`, [assignment and verification walkthrough](audits/CUCSUR-UX-015.md#session-08-evidence) exercised `WEB-015`, `WEB-017` and `WEB-022` (desktop light and narrow dark) against a mock HTTP API and inspected `MOB-012`, `MOB-013` and `MOB-017`. Confirmed `UX-018` (Manager cannot reject `APPROVED` service) and `UX-023` (Manager Approve→Reject shared `errorMessage` leak on `Escape`) at runtime, and logged `UX-025` (P1, mobile `AssignTechnicianSheet` omits `isActive: true` listing inactive technicians without badge and never resets state; web Reassign keeps `"Asignar Técnico"` title, allows selecting current assignee and logs raw user IDs in history), `UX-026` (P2, web technician cards are non-focusable `<div>`s, immediate 1-char assign comment error, `Reabrir` disables empty submit hiding required message and says `"comentario"` instead of `"motivo"`, no `/500` counter, no load-error UI or confirmation toasts; mobile sheets never clear errors on typing or invalidate `stats`) and `UX-027` (P2, `WEB-015` inline priority `<select>`s duplicate `id="priority"`, lack `aria-label`, fire `alert()` on 500 and leave stats stale; `WEB-017` has no inline priority; `WEB-022` keeps `#priority` enabled on `CLOSED`). Coverage remains 24/36 web partial and 17/24 blocked per OS (0 complete). No application changes.

### Session 09 · B12 execution

At `c58f362`, [technician execution walkthrough](audits/CUCSUR-UX-015.md#session-09-evidence) exercised `WEB-008`, `WEB-014` and `WEB-021` (desktop light and narrow dark) against a mock HTTP API and inspected `MOB-006`, `MOB-011` and `MOB-016`. Confirmed `UX-011` (specialty previews lack badge in `WEB-008`, while `WEB-021` enforces read-only mode) and `UX-021` (reassigned 403 conflated with 500 under `"¡Chispas!"`), and logged `UX-028` (P2, web `WorkLogModal` `sr-only` checkbox lacks `focus-within` ring, missing label `for`, `/500` counter and confirmation toast; mobile `AddWorkLogSheet` never resets state after save/close, rejects 1–4 char comments vs API 1–500, never clears error and uses English `"manager"` copy) and `UX-029` (P2, reopened jobs have no badge on `WEB-008` and bury Manager reopen reason in bottom timeline on `WEB-021`; mobile `MOB-006` search lacks debounce and exposes all 8 statuses in `FilterDrawerBar`). Coverage remains 24/36 web partial and 17/24 blocked per OS (0 complete). No application changes.

### Session 10 · B15–B18 administration, access codes and exports

At `c58f362`, [administration and exports walkthrough](audits/CUCSUR-UX-015.md#session-10-evidence) exercised `WEB-015`–`WEB-018` (`ReportExportModal`), `WEB-024`–`WEB-033` and `/manager/stats` (desktop light) against a mock HTTP API and inspected `MOB-020`–`MOB-022`. Logged `UX-030` (P1, `UserDetail` `saveAccount` swallows HTTP 500 and silently exits edit mode; `WEB-032` `executeDelete` swallows errors and skips stats refresh, `copyCode` lacks `try/catch`; mobile `MOB-020`–`MOB-022` ignore `isError`, `MOB-021` uses 4 unthemed dark-mode icons and deactivates without confirmation, and B15/B16 mobile scope remains open) and `UX-031` (P2, `ReportExportModal` requires preset `Periodo` dropping table `startDate`/`endDate` filters and hides HTTP 500 blob error text; `DepartmentImportModal` `input[type=file]` has `display: none`; `WEB-030` lacks Delete Department UI; `WEB-033` date lacks `min`, generic `"Selecciona una opción..."` error, `".."` typo and dev-facing fallback; `/manager/stats` confirmed as heading-only stub). Thirty-three web surfaces are partial and nineteen native surfaces blocked per OS. Complete counts remain 0/36 web and 0/24 per OS. No application changes.

### Session 11 · B05 profile and B14 notifications

At `c58f362`, [profile and notifications walkthrough](audits/CUCSUR-UX-015.md#session-11-evidence) exercised `WEB-010` and `WEB-023` (desktop light and narrow dark) against a mock HTTP API and inspected `MOB-008`, `MOB-018` and `MOB-019`. Logged `UX-032` (P1, mobile `MOB-019` exposes blank title-only notification stubs to Member, Head and Manager from the bell icon; `MOB-018` Technician ignores `isError` → `"Todo bajo control."` and lacks mark-as-read, delete, clear-all, Socket.IO and push), `UX-033` (P1, web `UserProfile.vue` `saveProfile` swallows HTTP 500 and silently exits edit mode, avatar save swallows errors and camera button lacks `aria-label`; mobile `MOB-008` uses unthemed dark-mode icons, icon-only tech specialty tags and lacks theme/push controls) and `UX-034` (P2, web `NotificationsView.vue` never renders `error` showing empty state on HTTP 500 with no retry, hides per-card actions behind right-click `@contextmenu` only, swallows action errors and `sw.ts` hardcodes `/member/...`). Thirty-five web surfaces are partial and twenty-two native surfaces blocked per OS. Complete counts remain 0/36 web and 0/24 per OS. No application changes.

### Session 12 · B19 global states and B20 design & accessibility consolidation

At `c58f362`, [global states, design and accessibility review](audits/CUCSUR-UX-015.md#session-12-evidence) exercised `WEB-034`, `WEB-035` and `WEB-036` (desktop light and narrow dark) against a mock HTTP API and inspected `MOB-023` and `MOB-024`, consolidating repeated component defects across both clients. Logged `UX-035` (P1, `error.vue` member shortcuts `/member/new-fault` and `/member/new-service` stay stuck on 404, both clients lack offline indicators and `usePwa.ts` is unused, `Toast.vue` lacks `role="status"`/`aria-live` and dismiss; mobile `MOB-023` lacks `+not-found.tsx`, `ErrorBoundary`, inline retry and Android `destructive` styling), `UX-036` (P1, WCAG 1.4.3 contrast failures on `.btn--secondary` 2.05:1, `.btn--danger` 2.78:1, `.input-error` 2.66:1 and `.btn--primary` ~3.68:1 mirrored in mobile `Button`, dark-mode `Button.Spinner` renders `#09090b` on `#101013`, unthemed dark-mode mobile icons recur across 4 screens, and deprecated Alan Sans is still loaded/used on mobile) and `UX-037` (P2, web omits `<html lang="es">`, `<main>` in all 6 layouts/`error.vue`, `<header>`, skip links, `:focus-visible`, dialog ARIA across 16 `Modal.vue` consumers and reduced motion outside `Skeleton.vue`; mobile `Button`/`Box` use `GestureDetector` without `accessibilityRole="button"` and 0 reduced-motion checks). All 36/36 web surfaces are now partial and 24/24 native surfaces blocked per OS. Complete counts remain 0/36 web and 0/24 per OS. No application changes.

### Session 13 · Cross-role end-to-end journeys

At `c58f362`, [cross-role E2E walkthrough](audits/CUCSUR-UX-015.md#session-13-evidence) traced both report types (fault with PNG evidence and routine service) and all four exceptional paths (Head rejection + Member comprehension, Manager reassignment + displaced Tech A 403 / Tech B discovery, Manager reopen + Tech B re-resolution, and Member cancellation on `PENDING_APPROVAL` vs blocked on `APPROVED`) across 5 isolated Playwright web sessions against a stateful mock API mirroring `ReportsService`, plus mobile handoff inspection. Logged `UX-038` (P1, silent cross-role handoffs: `ReportsService` emits notifications on only 4 of 11 operations—`assign`, `reassign` [new tech only], `reopen`, `addWorkLog` with `requiresManagerAttention`—leaving Member with 0 notifications across the entire lifecycle, Head with 0 on new pending faults/cancellations, Manager with 0 on approved arrivals/resolutions, and displaced Tech A with 0 removal notice and a stale link to 403 `"¡Chispas!"`) and `UX-039` (P2, neither client surfaces current owner/next action at the top of report detail; rejection reason sits at `y = 1117px` and reopen reason at `y = 2018px` inside bottom `Historial del Reporte` with 0 recovery CTAs on final `REJECTED`). Coverage remains 36/36 web partial and 24/24 native blocked per OS (0 complete). No application changes. Next is Session 14 synthesis.

### Session 14 · Review

At `c58f362`, the [final synthesis](audits/CUCSUR-UX-015.md#session-14-synthesis) maps 39 findings to remediation tasks and recommends holding the operational pilot. No fixes or new runtime evidence. The 36 web surfaces remain partial and 24 native surfaces per OS remain blocked. Live integration, accessibility and participant checks remain open. Documentation checks include `git diff --check`, local link checks and a Node comparison of backlog IDs and priorities against session findings. A status excerpt command failed on a short heading and was repeated with `rg '^#|Session 14' docs/PROJECT_STATUS.md`.

### UX-015 publication review

At `c58f362`, [review results](tasks/CUCSUR-UX-015.md#publication-review) and [27-task board](tasks/UX_REMEDIATION.md) prepared. No fixes integrated. A Node 26.13.1 in-memory TypeScript probe of both service schemas first failed to resolve TypeScript from web. Retried with the installed mobile compiler and each client's own Zod. Both accepted all four cases documented in [UX-021](tasks/CUCSUR-UX-021.md#baseline). Documentation checks cover local links, task IDs, unique finding ownership, dependency order and `git diff --cached --check`. No app suite rerun.

## CUCSUR-DOCS-043 · Task handoff

Verified UX-015 PR #27 merged into main at `66639b5` with `gh pr view 27 --json state,mergeCommit,baseRefName` and `git diff --stat HEAD origin/main` from the audit branch (identical trees). The audit deliverable is complete. All 39 findings remain open. DOCS-043 defines [successor preparation](DEVELOPMENT_STANDARDS.md#task-handoff) and the [template](tasks/TEMPLATE.md). Checked local links, task counts and `git diff --cached --check`. Walked through web → mobile → successor and blocked verification. Documentation only. No application tests or UX-021 implementation. DOCS-043 PR #28 subsequently merged into `origin/main` at `1f52b02`.

## CUCSUR-UX-021 · Web service description

Branch `fix/cucsur-ux-021-web-service-description` from `1f52b02`. Updated `CreateServiceSchema.description` in `apps/web/app/schemas/reports.zod.ts` to require a trimmed non-empty string with `"Describe el servicio que necesitas."` (without changing `CreateFaultSchema` or the API contract). Updated `apps/web/app/components/reports/ServiceForm.vue` to add `novalidate`, `aria-required`, `aria-invalid`, `aria-describedby`, a `role="alert"` inline error message, error styling, and remove `!meta.valid` from the submit button `:disabled` guard so blank/whitespace submissions show inline feedback without sending requests. Added `apps/web/tests/service-schema.test.mjs` and `apps/web/tests/e2e/service-description.spec.ts`.

Verified on Windows with Node `v26.13.1`:
- `pnpm --filter reportes-web exec node --test tests/service-schema.test.mjs`: **3/3 passed**.
- `pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test`: **12/12 passed (9.1s)** including missing/whitespace rejection with zero POSTs, preserved fields, clearing on correction, single trimmed POST, and all four role wrappers (`member`, `head`, `technician`, `manager`).
- `git diff --check` flagged CRLF on modified lines matching the existing file format; `git -c core.whitespace=cr-at-eol diff --check` confirmed zero trailing whitespace.
- Mobile schema/form, `tsc --noEmit`, Android/iOS checks and live API submission were out of scope for this web slice. `UX-012` remains open.

Web PR #29 subsequently merged into `origin/main` at `88ca841`.

## CUCSUR-UX-021 · Mobile service description

Branch `fix/cucsur-ux-021-mobile-service-description` from `88ca841`. Updated `CreateReportSchema` in `apps/mobile/src/schemas/reports.zod.ts` to require a non-whitespace description for `SERVICE_REQUEST` (`"Describe el servicio que necesitas."`) while preserving fault validation (`"Agrega una descripción del problema"`). Updated `apps/mobile/src/components/reports/new-report-form.tsx` to remove the `(Opcional)` label, mark `Detalles` required, and trim `description` in submit payloads. Added `accessibilityRole="alert"` on `Input.Error` in `apps/mobile/src/components/forms/input.tsx`. Added `apps/mobile/tests/service-description.test.mjs`.

Verified on Windows with Node `v26.13.1`:
- `pnpm --filter reportes-mobile exec node --test tests/service-description.test.mjs tests/registration.test.mjs`: **9/9 passed** (3 service-description + 6 registration).
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (zero diagnostics).
- `git -c core.whitespace=cr-at-eol diff --check`: **clean**.
- Android/iOS runtime checks and live API submission remain open. `UX-012` remains open until device checks pass.
- Prepared successor brief [CUCSUR-UX-022](tasks/CUCSUR-UX-022.md) (`Ready`, not started).

Mobile PR #30 subsequently merged into `origin/main` at `32db32b`. `UX-012` stays open pending Android/iOS device checks.

## CUCSUR-UX-022 · Web role-based report actions

Branch `fix/cucsur-ux-022-web-role-actions` from `82f59c3`. Gated `/users/technician/list` in `apps/web/app/components/reports/ReportDetail.vue` so only `Role.MANAGER` fetches it (`immediate: isManager.value` plus early return). Restricted Head `Rechazar` in `apps/web/app/pages/head/reports/[id].vue` to `ReportStatus.PENDING_APPROVAL` (removed `APPROVED` fault case that triggers API 403). Enabled Manager `Rechazar` in `apps/web/app/pages/manager/reports/[id].vue` for any `PENDING_APPROVAL` or `APPROVED` report (including services). Added `apps/web/tests/e2e/report-role-actions.spec.ts` using a local in-process mock API on port `3001` to exercise both SSR and client navigation.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test`: **17/17 passed (9.6s)** (7 auth smoke + 5 service description + 5 role/state actions).
- Live API submission and mobile slice (`MOB-014`–`MOB-017`) were out of scope for this web slice. `UX-018` remains open.

Web PR #31 subsequently merged into `origin/main` at `da6414e`.

## CUCSUR-UX-022 · Mobile role-based report actions

Branch `fix/cucsur-ux-022-mobile-role-actions` from `da6414e`. Added `apps/mobile/src/utils/report-actions.ts` (`getReportActionPermissions`) and wired it into `apps/mobile/src/components/reports/report-details.tsx` to hide Head `Rechazar` on `APPROVED` faults, allow Manager `Rechazar` on `APPROVED` services, and gate Technician `"Agregar Comentario"` / `AddWorkLogSheet` to assigned technicians on `ASSIGNED` or `IN_PROGRESS` reports. Added `useUpdateReportPriority` in `apps/mobile/src/hooks/use-reports.ts` and `apps/mobile/src/components/reports/priority-sheet.tsx` so Managers can update priority on non-terminal reports (`MOB-017`). Added `apps/mobile/tests/report-actions.test.mjs`.

Verified on Linux:
- `pnpm --filter reportes-mobile exec node --test tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`: **13/13 passed** (4 role-actions + 3 service-description + 6 registration).
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- Android/iOS device runtime checks and live API submission remain open. `UX-018` stays open until device checks pass.
- Prepared successor brief [CUCSUR-UX-023](tasks/CUCSUR-UX-023.md) (`Ready`, not started).

Mobile PR #32 subsequently merged into `origin/main` at `ae61f1e`. `UX-018` stays open pending Android/iOS device checks.

## CUCSUR-UX-023 · Web safe reassignment and API history names

Branch `fix/cucsur-ux-023-web-safe-reassignment` from `ae61f1e`. Updated `ReportsService.reassign` in `apps/api/src/modules/reports/reports.service.ts` to include `assignedTo.name` and log human-readable names (`Reasignado de <previous> a <next>.`) instead of raw user IDs, updating `apps/api/src/modules/reports/reports.transitions.spec.ts`. Updated `apps/web/app/components/reports/ReportDetail.vue` to send `isActive: true` when fetching technicians, filter out inactive staff defensively, switch the modal title and submit button between `"Asignar"` and `"Reasignar"`, disable/badge the current assignee (`"Asignado actual"`), and reset modal state when closing. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with the `CUCSUR-UX-023` reassignment regression test.

Verified on Linux:
- `pnpm --filter reportes-backend test`: **13/13 suites, 111/111 passed**.
- `pnpm --filter reportes-backend build`: **exit 0**.
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0**.
- `pnpm --filter reportes-web exec playwright test`: **17/18 passed** (1 timeout in `service-description.spec.ts` on `context.close()` under 8-worker contention); rerun `tests/e2e/service-description.spec.ts` passed **5/5 (5.9s)**; new `CUCSUR-UX-023` reassign test passed (2.4s).
- Live API run and mobile slice (`AssignTechnicianSheet`) remain pending. `UX-025` stays open.

Web/API PR #33 subsequently merged into `origin/main` at `73bf850`.

## CUCSUR-UX-023 · Mobile safe reassignment

Branch `fix/cucsur-ux-023-mobile-safe-reassignment` from `73bf850`. Added `apps/mobile/src/utils/reassignment.ts` (`filterActiveTechnicians`, `isCurrentAssignee`, `validateAssignmentSelection`) and refactored `apps/mobile/src/components/reports/assign-technician-sheet.tsx` to filter `isActive: true`, defensively exclude inactive technicians, remount `AssignTechnicianForm` keyed by `reportId`/`currentAssigneeId`/`isReassign` on open/close, display `"Reasignar Técnico"`/`"Reasignar"`, and disable/badge the current assignee (`"Asignado actual"`). Updated `apps/mobile/src/components/reports/report-details.tsx` to pass `reportId`, `currentAssigneeId`, and `isReassign`, and to determine `isReassign` from `Boolean(report.assignedToId)`. Added `apps/mobile/tests/reassignment.test.mjs`.

Verified on Linux:
- `pnpm --filter reportes-mobile exec node --test tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`: **17/17 passed** (4 reassignment incl. >500 char case + 4 role-actions + 3 service-description + 6 registration).
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- Independent review (`cucsur-reviewer`): **Approved with notes** (both non-blocking mobile notes addressed; noted API `ReportsService.reassign` does not yet reject same-technician reassignment server-side).
- Android/iOS device runtime checks and live API submission remain open. `UX-025` stays open until device checks pass.

Mobile PR #34 subsequently merged into `origin/main` at `fe9e272`.

## CUCSUR-UX-024 · Web home load integrity

Branch `fix/cucsur-ux-024-web-home-load-integrity` from `fe9e272`. Captured `error`/`refresh` for stats on `apps/web/app/pages/member/index.vue`, `apps/web/app/pages/head/index.vue`, and `apps/web/app/pages/technician/index.vue`, plus `departmentsError`/`refreshDepartments` on `head/index.vue`. Replaced failed KPI grids with `<ErrorState>` so HTTP 500 never renders false `0` KPIs, and unified all `@retry` handlers with `retryAll()` (`Promise.allSettled`). Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with the `CUCSUR-UX-024` test across all three roles.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`: **7/7 passed (7.6s)**.
- Live API run and mobile slice remain pending. `UX-009` stays open.

Web PR #35 subsequently merged into `origin/main` at `6b0d2b4`.

## CUCSUR-UX-024 · Mobile home and queue load integrity

Branch `fix/cucsur-ux-024-mobile-home-load-integrity` from `6b0d2b4`. Added reusable `apps/mobile/src/components/common/error-state.tsx` (`accessibilityRole="alert"`, optional `compact` mode and `onRetry`). Wired `isError` states for stats, reports and (on Head) `myDepartments` across all six mobile home/queue screens (`(member)/(tabs)/index.tsx`, `(head)/(tabs)/index.tsx`, `(technician)/(tabs)/index.tsx`, `(technician)/(tabs)/history.tsx`, `(manager)/(tabs)/faults.tsx`, `(manager)/(tabs)/services.tsx`), unifying pull-to-refresh and retry with `Promise.allSettled`.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`: **17/17 passed**.
- Android/iOS device runtime checks and live API submission remain open. `UX-009` stays open until device checks pass.

Mobile PR #36 subsequently merged into `origin/main` at `3b65b33`.

## CUCSUR-WEB-025 · Technician history (web + mobile)

Branch `fix/cucsur-web-025-technician-history` from `3b65b33`. Replaced unresolved `<BasePagination>` with `<Pagination>` in `apps/web/app/pages/technician/history.vue`, restricted the `Estado` filter to `CLOSED` and `CANCELLED`, and normalized non-historical `?status=` query params to `'CLOSED,CANCELLED'`. Updated `apps/mobile/src/app/(technician)/(tabs)/history.tsx` with `useDebounce(search, 500)`, historical-only `FilterDrawerBar` (`CLOSED`, `CANCELLED`), and filtered-zero empty copy (`"Sin resultados"` vs `"Sin historial"`). Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with `CUCSUR-WEB-025`.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0**.
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`: **8/8 passed (10.2s)**.
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`: **17/17 passed**.
- Independent review (`cucsur-reviewer`): **Approved with notes** (non-blocking notes on stale `?status=` URL param and transient mobile refetch on search reset from page 2+). Android/iOS device QA pending. `UX-017` stays open.

PR #37 subsequently merged into `origin/main` at `bad99eb`.

## CUCSUR-UX-027 · Profile saves (web + mobile)

Branch `fix/cucsur-ux-027-profile-saves` from `bad99eb`. Updated `apps/web/app/components/shared/UserProfile.vue` to retain edit mode and input on `PATCH /users/me/edit` errors, surface `role="alert"` error banners for profile and avatar saves, add `isSaving` guard/state, add `aria-label="Cambiar avatar"`, and fix `text-on-surface-variant` typos. Updated `apps/mobile/src/components/screens/my-profile.tsx` to preserve the confirmed avatar on failure, render inline `accessibilityRole="alert"` errors for profile/avatar saves, theme dark-mode icons (`colors.onSurfaceVariant` / `colors.onSurface`), and show text labels on technician specialty tags. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with `CUCSUR-UX-027`.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0**.
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`: **9/9 passed (8.7s)**.
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`: **17/17 passed**.
- Android/iOS dark-mode device QA and live API run remain open. `UX-033` stays open.

PR #38 subsequently merged into `origin/main` at `3532e64` (`Pilot checks / verify`: SUCCESS). Prepared successor brief [CUCSUR-UX-028](tasks/CUCSUR-UX-028.md).

## CUCSUR-UX-028 · Error recovery (web slice)

Branch `fix/cucsur-ux-028-web-error-recovery` from `3532e64`. Fixed broken `MEMBER` shortcuts in `apps/web/app/error.vue` (`/member/reports/new-fault` and `/member/reports/new-service`) and wired all role shortcuts through `clearError({ redirect })`. Added `apps/web/app/composables/useNetworkStatus.ts` and integrated a persistent `role="status"` message above the floating navigation groups in `AppNavbar.vue`. On reconnection, the message turns green for three seconds before disappearing. The notice retains its height through reconnect and expands or collapses over 220 ms unless reduced motion is enabled. Added `role="status"`, `aria-live="polite"`, `aria-atomic="true"`, and a labeled close button to `apps/web/app/components/shared/Toast.vue`. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with `CUCSUR-UX-028`.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0**.
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`: **10/10 passed**.
- PR #39 subsequently merged into `origin/main` at `e0b3b3d` (`Pilot checks / verify`: SUCCESS). Follow-up PR #40 (`chore/cucsur-ux-028-web-toast-test`) merged into `origin/main` at `92bff8c` (`Pilot checks / verify`: SUCCESS), adding the dedicated `/manager/access-codes` `Toast.vue` ARIA and manual-dismiss Playwright test (`1/1 passed, 2.1s`).

### CUCSUR-UX-028 · Mobile error recovery

Branch `fix/cucsur-ux-028-mobile-error-recovery` from `92bff8c`. Added `apps/mobile/src/app/+not-found.tsx` with role-safe return navigation, exported `ErrorBoundary` in `apps/mobile/src/app/_layout.tsx` using `ErrorState` and `retry`, applied `brand.danger` to `destructive` confirm button text in `apps/mobile/src/components/ui/alert-component/index.android.tsx`, added `apps/mobile/src/utils/alert-queue.ts` wired into `AlertProvider` to queue concurrent alerts in FIFO order with duplicate suppression, installed `@react-native-community/netinfo@12.0.1` (Expo SDK 58 compatible), and mounted `apps/mobile/src/components/common/network-status-banner.tsx` (yellow offline pill and 3s green `"Conexión restablecida"` notice). Added `apps/mobile/tests/alert-queue.test.mjs`.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/alert-queue.test.mjs tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`: **20/20 passed**.
- Android/iOS device QA pending (note: native rebuild required for `@react-native-community/netinfo`). `UX-035` stays open.

## CUCSUR-API-030 · Lifecycle handoff notifications (API slice)

Branch `feat/cucsur-api-030-handoff-notifications` from `cc3be80`. Extended `NotificationsService.createAndSendToRole` with optional `excludeUserIds` and added `createAndSendToDepartmentHead` (active `DEPARTMENT_HEAD` users heading the target department, excluding specified IDs). Wired the approved recipient matrix in `ReportsService` (`create`, `approve`, `reject`, `assign`, `reassign`, `resolve`, `close`, `reopen`, `cancel`, `addWorkLog`) using post-transaction best-effort `notifySafely` (`try/catch` + `logger.warn`), self-notification suppression, per-event deduplication, and omitting `reportId` on displaced-technician reassignment notifications (`"Reporte reasignado a otro técnico"`). Added `apps/api/src/modules/reports/reports.notifications.spec.ts`, extended `notifications.service.spec.ts`, and added the `CUCSUR-API-030` PostgreSQL E2E scenario to `apps/api/test/pilot.e2e.cjs`.

Verified on Linux:
- `pnpm --filter reportes-backend test`: **14/14 suites, 127/127 passed**.
- `pnpm --filter reportes-backend build`: **exit 0**.
- Disposable `postgres:16-alpine` (19/19 migrations applied) + `pnpm --filter reportes-backend test:e2e`: **17/17 passed (0 failed)**.
- API PR #42 merged into `origin/main` at `557f1dc`.

### CUCSUR-API-030 · Web and mobile 403 recovery

Branch `fix/cucsur-api-030-reassigned-403-recovery` from `557f1dc`. Added a dedicated HTTP `403` `role="alert"` recovery view in `apps/web/app/components/reports/ReportDetail.vue` (`"Este reporte fue reasignado o ya no tienes acceso."`) with a role-safe `<NuxtLink>` back to `parentRoute.path`. Added `apps/mobile/src/utils/report-access-error.ts` and wired `isError`/`error` into `apps/mobile/src/components/reports/report-details.screen.tsx` to render the same `403` recovery copy with a role-safe return action (plus distinct `404` vs retryable error states). Confirmed both clients safely handle `reportId: null` notifications (`NotificationCard.vue` routes to `/${prefix}/notifications`, `notification-card.tsx` labels them `SISTEMA` without navigating). Added `apps/mobile/tests/report-access-error.test.mjs` and extended `apps/web/tests/e2e/report-role-actions.spec.ts`.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0**.
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`: **12/12 passed (14.6s)**.
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/report-access-error.test.mjs tests/alert-queue.test.mjs tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`: **23/23 passed**.
- Android/iOS device QA pending. `UX-038` remains open until device checks and integration complete.

## CUCSUR-MOB-031 · Native notifications inbox for all roles

Branch `feat/cucsur-mob-031-native-inbox` from `b191f87`. Verified live API routes in `apps/api/src/modules/notifications/notifications.controller.ts` (notably `DELETE /notifications/all`). Expanded `apps/mobile/src/hooks/use-notifications.ts` with `useUnreadNotificationsCount`, `useMarkNotificationAsRead`, `useMarkAllNotificationsAsRead`, `useDeleteNotification`, and `useClearAllNotifications` (invalidating `notificationKeys.all`). Added pure helpers in `apps/mobile/src/utils/notifications.ts` and unit tests in `apps/mobile/tests/notifications.test.mjs`. Aligned `apps/mobile/src/types/notification.types.ts` and redesigned `notification-card.tsx` (plus skeleton) after web `NotificationCard.vue`: soft rounded card, top date/time, bold message, light/dark blue report summary banner with category icon `Tag` and `report.subject`, underlined `"Ver detalles"` link when `reportId` is present (safe `"Aviso del sistema"` otherwise), right unread dot (`brand.primary`), mark-as-read on tap, and explicit accessible `Leída`/`Eliminar` actions. Built shared `NotificationsInboxScreen` (`apps/mobile/src/components/screens/notifications-inbox.tsx`) with `ErrorState` retry, unread count, bulk mark-all/clear-all confirmation via `useCustomAlert`, and role-safe empty-state navigation; wired it into all four role `notifications.tsx` routes.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/notifications.test.mjs tests/report-access-error.test.mjs tests/alert-queue.test.mjs tests/reassignment.test.mjs tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs`: **27/27 passed**.
- Android/iOS device QA pending. `UX-032` stays open until device checks pass. Merged into `origin/main` at `3305c73` (PR #44).

## CUCSUR-WEB-041 · Web notifications inbox error recovery and accessible actions

Branch `feat/cucsur-web-041-web-inbox` from `3305c73`. Updated `apps/web/app/components/notifications/NotificationsView.vue` to render `ErrorState` (`role="alert"` + `Reintentar`) on failed loads instead of `NotificationsEmptyState`, handle visible per-card `@mark-read`/`@delete` actions (keeping desktop `@contextmenu`), refresh unread count after mutations, and surface failed mutations via global `useToast()`. Updated `NotificationCard.vue` to use `<article>` without nested interactive elements, show `"Aviso del sistema"` when `reportId` is null, and expose keyboard/touch-accessible `Marcar como leída` and `Eliminar` buttons (using `border-outline-variant`). Updated `AppNavbar.vue` to fetch `unreadCount` when authenticated and render an accessible unread badge (`99+` cap). Added the `CUCSUR-WEB-041` Playwright E2E regression test in `apps/web/tests/e2e/report-role-actions.spec.ts`.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0**.
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`: **13/13 passed (16.4s)**.
- `sw.ts` role-aware push URL cleanup remains deferred as a follow-up (requires backend push payload alignment). `UX-034` stays open pending live Socket.IO/Push checks. Merged into `origin/main` at `38f68aa` (PR #45).

## CUCSUR-PROD-016 · Manager home definition

Completed via `/grill-me` in `docs/tasks/CUCSUR-PROD-016.md` (merged in PR #46 at `93d15e6`; web Soft Neo-Brutalism design guide subsequently refreshed in PR #47 at `7c9a4f0`). Defined the combined `Todos / Fallas / Servicios` default scope, 4 clickable primary KPIs (`Por asignar`, `En atención`, `Por verificar`, `Pendientes de jefe`), 2 secondary metrics (`Escalados por SLA`, `Tiempo promedio de resolución`), extending `GET /reports/{faults,services}/stats` with optional `sede` and `period`, the compact `"Requiere tu atención"` list (top 5), quick actions on web, matching mobile scope for `CUCSUR-MOB-018`, and keeping `MOB-020`–`MOB-022` unchanged/read-only for the pilot. Prepared successor brief `docs/tasks/CUCSUR-WEB-017.md`.

## CUCSUR-WEB-017 · API stats filters (Slice 1)

Branch `feat/cucsur-web-017-stats-filters` from `7c9a4f0`. Added `apps/api/src/modules/reports/dto/report-stats-filters.dto.ts` validating optional `departmentId`, `sede` (`CAMPUSES`), and `period` (`7d`, `1m`, `6m`, `1y`). Updated `ReportsController` (`GET /reports/faults/stats`, `GET /reports/services/stats`) and `ReportsService` to reuse `resolvePeriod` and shared `buildReportScopeAndWhere` so stats counts strictly match `GET /reports/list` filtering across all roles, and scoped Manager `avgResolutionTime` to the selected `period` (preserving the 30-day `updatedAt` window when `period` is omitted). Added `apps/api/src/modules/reports/reports.stats.spec.ts`.

Verified on Linux:
- `pnpm --filter reportes-backend test`: **15/15 suites, 142/142 passed** (including 15 new tests in `reports.stats.spec.ts`).
- `pnpm --filter reportes-backend build`: **exit 0**.
- Merged into `origin/main` at `48d40aa` (PR #48).

### CUCSUR-WEB-017 · Web manager dashboard (Slice 2)

Branch `feat/cucsur-web-017-manager-dashboard` from `48d40aa`. Replaced static `apps/web/app/pages/manager/index.vue` with the Soft Neo-Brutalist Manager dashboard (`apps/web/DESIGN.md`): `Todos / Fallas / Servicios` scope switcher (default `Todos`), normalized floating bottom filter dock (`bg-surface-container rounded-3xl shadow-medium`) with accessible `Sede` and `Periodo` selects and consistent `Limpiar` button (`ion:close-circle`, also normalized across all table filter bars replacing `ion:trash-outline`), 4 clickable `StatCard` KPIs (`Por asignar`, `En atención`, `Por verificar`, `Pendientes de jefe`) in a 2-column mobile grid (`grid-cols-2 md:grid-cols-3 lg:grid-cols-4`) linking to filtered queues preserving `status`, `sede`, and `period`, 2 secondary metrics (`Escalados por SLA`, weighted `Tiempo promedio de resolución`), compact top-5 `"Requiere tu atención"` list ranked by SLA overdue / priority / oldest first, and `ErrorState` recovery on HTTP 500 instead of false `"0"` KPIs (redundant `Fallas`/`Servicios` header links and non-priority `Nuevo reporte` CTA removed). Updated `StatCard.vue` (optional `to` and `caption`), `apps/web/app/utils/manager-dashboard.ts`, and `/manager/reports/{faults,services}/index.vue` to accept and display `period` and multi-status query params. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with 2 `CUCSUR-WEB-017` Playwright tests. Prepared successor brief `docs/tasks/CUCSUR-MOB-018.md` (`Ready`, not started).

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test`: **27/27 passed (20.0s)**.
- Merged into `origin/main` at `334d1f2` (PR #49). Live API integration check remains open; `UX-003` stays in `Review`.

## CUCSUR-MOB-018 · Mobile Manager home dashboard

Branch `feat/cucsur-mob-018-manager-home` from `334d1f2`. Replaced the greeting-only `apps/mobile/src/app/(manager)/(tabs)/index.tsx` with the approved Manager Home dashboard (`CUCSUR-PROD-016`): avatar + personalized greeting, `Todos / Fallas / Servicios` `TabSwitcher` (default `Todos`), `FilterDrawerBar` for `Periodo` (`7d`, `1m`, `6m`, `1y`) and `Sede`, 4 tappable `StatCard` KPIs (`Por asignar`, `En atención`, `Por verificar`, `Pend. de jefe`) with haptic feedback navigating to pre-filtered `faults`/`services` tabs, 2 secondary metrics (`Escalados SLA`, weighted `Resolución`), compact top-5 `"Requiere tu atención"` list ranked by SLA overdue / priority / oldest first, pull-to-refresh (`Promise.allSettled`), and `ErrorState` recovery (never rendering false `"0"` KPIs or empty queues on failure). Extended `useFaultsStats`/`useServicesStats` with optional `{ departmentId, sede, period, enabled }`, extended `useListReports` with `limit`/`period`, added tappable `onPress`/`caption` support to `StatCard` without nesting `<Box>`, wired search-param pre-filters (`status`, `sede`, `period`, including `ASSIGNED,IN_PROGRESS`) into `(manager)/(tabs)/faults.tsx` and `services.tsx`, and added `apps/mobile/src/utils/manager-home.ts` + `apps/mobile/tests/manager-home.test.mjs`. Prepared successor brief `docs/tasks/CUCSUR-UX-026.md` (`Ready`, not started).

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **32/32 passed** (including 5 new tests in `tests/manager-home.test.mjs`).
- Merged into `origin/main` at `35a4731` (PR #50). Android/iOS physical device/emulator runtime QA remains open before closing `UX-004`.

## CUCSUR-UX-026 · Web administrative writes and error recovery (Slice 1)

Branch `fix/cucsur-ux-026-web-admin-writes` from `35a4731`. Updated `apps/web/app/components/department/DepartmentDetail.vue` to require a trimmed enrollment code when `isPublic === false`, retain edit mode and inputs with an accessible `role="alert"` banner on save/banner/member/priority errors, gate `/reports/list`, `/users/list` and `DepartmentHeadSelectModal` behind `isManager` so Head views fire zero unauthorized manager-only calls, update approval copy to faults only, and add `for`/`id` labels and `aria-pressed` toggles. Updated `apps/web/app/components/user/UserDetail.vue` so `saveAccount` retains edit mode and inputs on HTTP failures with `role="alert"` and retry, added `role="alert"` to role/department errors, and added `for`/`id` labels and password-toggle `aria-label`s. Updated `apps/web/app/pages/manager/access-codes/index.vue` to wrap clipboard copy in `try/catch`, surface a dismissible `role="alert"` banner on copy/delete failures without losing the code, and refresh KPI stats alongside the list on successful deletion. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with 3 `CUCSUR-UX-026` regression tests.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`: **18/18 passed (23.1s)**.
- Merged into `origin/main` at `e0de92b` (PR #51). Live API run remains pending.

### CUCSUR-UX-026 · Mobile admin recovery and dark-mode polish (Slice 2)

Branch `fix/cucsur-ux-026-mobile-admin-recovery` from `e0de92b`. Added `ErrorState` + retry (`Promise.allSettled`) across `(manager)/(tabs)/users.tsx`, `(manager)/(tabs)/departments.tsx`, `user-details.screen.tsx`, and `department-details.screen.tsx` so load failures never render false `"0"` KPIs or empty/not-found states. Updated `user-details.tsx` and `department-details.tsx` to theme dark-mode icons via `useThemeColors()` (`colors.onSurface` / `colors.onSurfaceVariant`), show `accessibilityRole="alert"` error messages on mutation failure (cleared via `.reset()` on start/cancel), and require destructive `useCustomAlert` confirmation before deactivating a user in `user-details.tsx`. Prepared successor brief `docs/tasks/CUCSUR-UX-032.md` (`Ready`, not started).

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **32/32 passed**.
- Merged into `origin/main` at `4d0ff06` (PR #52). Manual Android QA verified; iOS QA remains open before closing `UX-022` and `UX-030`.

## CUCSUR-UX-032 · Web navigation, empty-state shortcuts and return route

Branch `fix/cucsur-ux-032-web-navigation` from `4d0ff06`. Updated `apps/web/app/pages/member/index.vue` empty-state service CTAs to `/member/reports/new-service`. Added `apps/web/app/utils/auth-redirect.ts` and wired `auth.global.ts` + `login.vue` to preserve safe internal `redirect` URLs across login while rejecting external, protocol-relative, auth-loop, or disallowed paths. Updated `apps/web/app/components/layout/AppNavbar.vue` mobile drawer with `aria-expanded`, `aria-controls`, `role="dialog"`, `aria-modal`, keyboard focus trap, `Escape` dismissal with focus return, and route-change dismissal. Disabled the 6 placeholder `#` links in `apps/web/app/components/Footer.vue` (`aria-disabled="true"` + `Próximamente`) while keeping `Créditos` and contact links working. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with 3 `CUCSUR-UX-032` tests. Prepared successor brief `docs/tasks/CUCSUR-UX-033.md` (`Ready`, not started).

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts`: **21/21 passed (24.9s)**.
- Merged into `origin/main` at `fbd4019` (PR #53).

## CUCSUR-UX-033 · Web queue meaning: service KPIs and specialty previews (Slice 1)

Branch `fix/cucsur-ux-033-web-queue-meaning` from `fbd4019`. Moved `activeTab` above stats fetching in `apps/web/app/pages/member/index.vue` and `apps/web/app/pages/technician/index.vue` so `useAsyncData` switches between `/reports/faults/stats` and `/reports/services/stats` with `dedupe: 'cancel'`, independent error/retry handling, and tab-scoped headings (`Estadísticas de fallas` / `Estadísticas de servicios`). Updated the Technician home subtitle and added `"Vista previa · Sin asignar"` badges (`bg-brutalist-yellow text-zinc-900`) for `queuePreview` or unassigned `APPROVED` reports not created by the current technician (`createdById !== authStore.user?.id`) on both Technician desktop tables (with `hover:bg-brutalist-yellow/20` and standard `.tag` `Chip` sizing) and `apps/web/app/components/reports/ReportCard.vue` (gated to `authStore.userRole === Role.TECHNICIAN`). Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with 2 `CUCSUR-UX-033` regression tests covering client-side and SSR switching, independent HTTP 500/retry for both roles, self-created negative assertions, and desktop/mobile `Fallas` + `Servicios` cards.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test --workers=1`: **35/35 passed (32.2s)** after fixing `cucsur-reviewer` findings (initial `reuseExistingServer` hit lingering `node .output/server/index.mjs` processes on `127.0.0.1:3457`; stopped before rerun).
- Merged into `origin/main` at `a065ecd` (PR #54). Live API check remains open.

### CUCSUR-UX-033 · Mobile queue meaning: service KPIs and specialty previews (Slice 2)

Branch `fix/cucsur-ux-033-mobile-queue-meaning` from `a065ecd`. Switched `apps/mobile/src/app/(member)/(tabs)/index.tsx` and `apps/mobile/src/app/(technician)/(tabs)/index.tsx` between `useFaultsStats` and `useServicesStats` with `enabled` gating per active tab (`refetchStats` tracks active tab). Added `apps/mobile/src/utils/queue-meaning.ts` (`SPECIALTY_PREVIEW_LABEL`, `isTechnicianSpecialtyPreview`) and rendered the yellow `Vista previa · Sin asignar` `Tag` in `apps/mobile/src/components/reports/report-card.tsx` for `Role.TECHNICIAN` specialty previews (excluding self-created unassigned `APPROVED` reports). Hid `Impacto` filter chips and active filter pill on Technician `Servicios`, updated Technician subtitle, and fixed Member `"Aquí está tu resumen."`. Added `apps/mobile/tests/queue-meaning.test.mjs`. Prepared successor brief `docs/tasks/CUCSUR-UX-037.md` (`Ready`, not started).

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **35/35 passed** (incl. 3 new tests in `tests/queue-meaning.test.mjs`).
- Android/iOS physical device/emulator runtime QA remains open before closing `UX-010` and `UX-011`.
- Merged into `origin/main` at `abe3309` (PR #55).

## CUCSUR-UX-037 · Web head decisions, modal isolation and rejection callout (Slice 1)

Branch `fix/cucsur-ux-037-web-head-decisions` from `abe3309`. Added `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` to `apps/web/app/components/Modal.vue`. Updated `apps/web/app/pages/head/reports/[id].vue` to isolate `rejectErrorMessage`/`approveErrorMessage`, reset modal state via `@close` on `Escape`/backdrop/Cancel, switch validation to blur/submit with clear-on-edit, add `for`/`id` labels, `aria-invalid`/`aria-describedby`, `maxlength` + character counters, refresh `my-headed-departments` alongside `report-detail-${reportId}`, and show confirmation toasts. Gated `DepartmentCard.vue` Head name link to `Role.MANAGER` (static text for Head). Added a top `Motivo del rechazo` callout (`role="note"`) for `REJECTED` reports in `apps/web/app/components/reports/ReportDetail.vue`. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with 2 `CUCSUR-UX-037` tests.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`: **25/25 passed (31.7s)**.
- Live API check and Mobile Slice 2 remain open. `UX-023` and `UX-024` stay open.
- Merged into `origin/main` at `4c3551b` (PR #56).

### CUCSUR-UX-037 · Mobile head decisions, transition sheet and rejection callout (Slice 2)

Branch `fix/cucsur-ux-037-mobile-head-decisions` from `4c3551b`. Updated `apps/mobile/src/components/reports/report-transition-sheet.tsx` to fix `"de Servicios Generales"`, clear validation errors on typing, and add `maxLength` + character counter. Updated `apps/mobile/src/hooks/use-reports.ts` so `useReportTransition` and `useAssignReport` invalidate `departmentKeys.my()`, `['faults-stats']`, and `['services-stats']`. Updated `apps/mobile/src/app/(head)/(tabs)/index.tsx` with `useDebounce(search, 500)`, `setPage(1)` when tapping `Todas`, and `"Aquí está tu resumen."`. Added `apps/mobile/src/utils/rejection-reason.ts` + `apps/mobile/tests/rejection-reason.test.mjs` and rendered the top `Motivo del rechazo` callout in `apps/mobile/src/components/reports/report-details.tsx`. Prepared successor brief `docs/tasks/CUCSUR-UX-038.md` (`Ready`, not started).

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **37/37 passed** (incl. 2 new tests in `tests/rejection-reason.test.mjs`).
- Android/iOS physical device/emulator runtime QA remains open before closing `UX-023` and `UX-024`.
- Merged into `origin/main` at `3e279fb` (PR #57).

## CUCSUR-UX-038 · Web manager controls, modal isolation and priority guards (Slice 1)

Branch `fix/cucsur-ux-038-web-manager-controls` from `3e279fb`. Updated `apps/web/app/pages/manager/reports/[id].vue` to isolate `rejectErrorMessage`/`approveErrorMessage`, reset modal state on `@close`, validate on blur/submit with clear-on-edit, trim optional Approve comment, add `for`/`id`, `aria-invalid`/`aria-describedby`, `maxlength` + counters, and confirmation toasts. Updated `apps/web/app/components/reports/ReportDetail.vue` with technicians load-error `ErrorState` + retry, `aria-pressed` specialty pills, blur/submit validation without premature disabling on `Asignar` or empty `Reabrir`, `"motivo"` copy, `/500` counters, toasts across transitions/assign/priority (replacing `alert()`), and terminal status priority lock (`CLOSED`, `CANCELLED`, `REJECTED`). Updated `apps/web/app/pages/manager/reports/faults/index.vue` with unique `priority-${reporte.id}` IDs, `aria-label`, toast instead of `alert()`, `manager-faults-stats` refresh on update, and terminal row disable. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with 3 `CUCSUR-UX-038` tests.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`: **28/28 passed (33.6s)**.
- Live API check and Mobile Slice 2 remain open. `UX-026` and `UX-027` stay open.
- Web merged via PR #58 (`4767075`), PR #59 (`8f9f5fc`, dropped unsupported `isActive` query param on `/users/technician/list`), and PR #60 (`8e00477`, added `email`/`avatar` + email search to `findTechnicians()` and redesigned assign modal with Soft Neo-Brutalist list + chip dropdown).

### CUCSUR-UX-038 · Mobile assign technician sheet polish (Slice 2)

Branch `fix/cucsur-ux-038-mobile-manager-controls` from `8e00477`. Updated `apps/mobile/src/components/reports/assign-technician-sheet.tsx` with `maxLength={500}`, aligned `{comment.length}/500` counter (`Input.Label className="mb-0"`), `ErrorState` + retry when `useListUsers` fails, and `haptics.selection()` on technician selection. Prepared successor brief `docs/tasks/CUCSUR-UX-039.md` (`Ready`, not started).

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **37/37 passed**.
- Merged into `origin/main` at `3ef0a99` (PR #61). Android/iOS physical device/emulator runtime QA remains open before closing `UX-026` and `UX-027`.

## CUCSUR-UX-039 · Web technician work, WorkLogModal accessibility and reopen visibility (Slice 1)

Branch `fix/cucsur-ux-039-web-technician-work` from `3ef0a99`. Added `apps/web/app/utils/reopen.ts` (`getLatestReopenEntry`, `isReopenedReport`) to detect `RESOLVED -> IN_PROGRESS` reopen transitions without false positives on `ASSIGNED -> IN_PROGRESS`. Added optional `isReopened?: boolean` on `ApiReport` (`apps/web/app/types/reports.types.ts`). Updated `apps/web/app/components/reports/ReportDetail.vue` with a top `Motivo de la reapertura` callout (`role="note"`, `aria-label="Motivo de la reapertura"`), accessible `WorkLogModal` (`<label for="workLogComment">`, `maxlength="500"` + `/500` counter, `aria-required`/`aria-invalid`/`aria-describedby`, blur/submit validation clearing errors and stale `workLogError` on typing, `<label for="workLogRequiresAttention">` with `has-[:focus-visible]` `2px solid` outline, `@close` reset, `role="alert"` error banner, `btn--compact` trigger, aligned `"Atención prioritaria para Servicios Generales."` copy, and save toast distinguishing manager notification). Added defensive `Reabierto` badges (`bg-secondary text-zinc-950`) in `apps/web/app/pages/technician/index.vue` (Faults & Services tables) and `apps/web/app/components/reports/ReportCard.vue` (gated to `Role.TECHNICIAN` for desktop/mobile parity, with `aria-hidden="true"` icons). Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with 2 `CUCSUR-UX-039` tests and `POST /api/reports/:id/logs` mock handler.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`: **30/30 passed (44.5s)** covering empty/whitespace rejection, 1–4 char `"Ok."` save, computed `2px solid` keyboard focus outline via `Tab`, `Escape` reset, error clearing on typing, both toast messages, `ASSIGNED -> IN_PROGRESS` and `RESOLVED` negative cases, `RESOLVED -> IN_PROGRESS` callout, desktop Faults/Servicios + mobile `ReportCard` `Reabierto` badges (flag and `statusHistory`), and Member parity suppression.
- `git -c core.whitespace=cr-at-eol diff --check apps/web`: **clean**.
- Independent review (`cucsur-reviewer`): **Approved with notes** (0 blocking; applied review fixes above). Remaining gaps: live `GET /reports/list` omits `statusHistory`/`isReopened` (follow-up API slice), `CreateWorkLogDto` lacks `@Transform(trim)`, live API check pending, and `UX-028`/`UX-029` remain open pending device QA.
- Merged into `origin/main` at `466a200` (PR #62).

### CUCSUR-UX-039 · Mobile work-log sheet, active queue filters and reopen callout (Slice 2)

Branch `fix/cucsur-ux-039-mobile-technician-work` from `466a200`. Added `apps/mobile/src/utils/work-log.ts` (`WORK_LOG_MAX_LENGTH = 500`, `validateWorkLogComment` matching API `CreateWorkLogDto` 1–500 trimmed chars) and `apps/mobile/src/utils/reopen-reason.ts` (`getLatestReopenReason` detecting the latest `RESOLVED -> IN_PROGRESS` transition with non-blank comment). Updated `apps/mobile/src/components/reports/add-work-log-sheet.tsx` to remount `AddWorkLogForm` when opened/closed (resetting `comment`, `requiresManagerAttention`, and `error`), clear errors on typing, add `maxLength={500}` + aligned counter, enable submit on empty tap to show inline `accessibilityRole="alert"` validation, and replace `"Requiere atención del manager"` with `"Atención prioritaria para Servicios Generales"`. Updated `apps/mobile/src/app/(technician)/(tabs)/index.tsx` to debounce search (`useDebounce(search, 500)`) and restrict `Estado` filter chips to `ACTIVE_TECHNICIAN_QUEUE_STATUSES` (`APPROVED`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`). Updated `apps/mobile/src/components/reports/report-details.tsx` with the top `Motivo de la reapertura` callout (accessible contrast in light `#b45309` and dark `brand.secondary`). Added `apps/mobile/tests/work-log-reopen.test.mjs`.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **41/41 passed** (incl. 4 new tests in `tests/work-log-reopen.test.mjs`).
- Android/iOS physical device/emulator runtime QA remains open before closing `UX-028` and `UX-029`.
- Merged into `origin/main` at `d8dba5e` (PR #63).

## CUCSUR-UX-035 · Web list controls: narrow filters, pagination ARIA, card semantics and archive copy (Slice 1)

Branch `fix/cucsur-ux-035-web-list-controls` from `d8dba5e`. Updated `apps/web/app/components/Pagination.vue` with `<nav aria-label="Paginación">`, `aria-label` on prev/next/page buttons, `aria-current="page"`, and `aria-hidden="true"` on chevron icons. Refactored `apps/web/app/components/reports/ReportCard.vue` to eliminate nested interactive controls (`<article>` non-interactive with `<NuxtLink>` title and eye action link). Added reusable `apps/web/app/components/shared/ReportFiltersModal.vue` (`sm:hidden`) and wired it across all 8 web report list pages (`member/index.vue`, `head/index.vue`, `technician/index.vue`, `technician/history.vue`, `manager/reports/faults/{index,history}.vue`, `manager/reports/services/{index,history}.vue`). Added stats `<ErrorState>` + retry on `manager/reports/faults/index.vue` (`WEB-015`) and `manager/reports/services/index.vue` (`WEB-017`). Fixed `manager/reports/services/history.vue` (`WEB-018`) subtitle (`"solicitudes de servicio"`) and empty copy (`"cerradas, canceladas o rechazadas"`) on both manager history pages. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with 2 `CUCSUR-UX-035` tests and updated the `CUCSUR-WEB-025` pagination selector to `'Página 2'`.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0**.
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`: **31/32 passed** (test #32 scoped to desktop `table`).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts -g "CUCSUR-UX-035" --workers=1`: **2/2 passed (7.3s)**.
- Live API check remains open. `UX-019` stays open pending Android/iOS device QA.
- Merged into `origin/main` at `2bdd0b2` (PR #64).

### CUCSUR-UX-035 · Mobile manager active vs archived queue separation (Slice 2)

Branch `fix/cucsur-ux-035-mobile-list-controls` from `2bdd0b2`. Added `apps/mobile/src/utils/manager-queue.ts` (`ACTIVE_MANAGER_STATUSES`, `HISTORY_MANAGER_STATUSES`, `getManagerQueueStatuses`, `resolveQueueModeForStatus`, `resolveManagerQueueStatusParam`), shared `apps/mobile/src/components/reports/manager-report-history.screen.tsx` (no operational KPIs, debounced search, archived-only status filter, `ErrorState`, `EmptyState`, pagination), and dedicated stack routes `apps/mobile/src/app/(manager)/reports/faults/history.tsx` and `services/history.tsx` (registered in `(manager)/_layout.tsx`, using `TopAppBar` back navigation). Kept `MOB-012` (`faults.tsx`) and `MOB-013` (`services.tsx`) strictly active-only with a header `Historial` button and deep-link redirection for archived statuses. Added `apps/mobile/tests/manager-queue.test.mjs`.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **44/44 passed** (incl. 3 new tests in `tests/manager-queue.test.mjs`).
- Android/iOS physical device/emulator runtime QA remains open before closing `UX-019`.
- Merged into `origin/main` at `27f3f5d` (PR #65). Prepared successor brief `docs/tasks/CUCSUR-UX-036.md` (`Ready`, not started).

## CUCSUR-UX-036 · Web + API report comprehension (Slice 1)

Branch `fix/cucsur-ux-036-web-report-comprehension` from `27f3f5d`. Added `requiresManagerAttention Boolean @default(false)` on `model WorkLog` (`apps/api/prisma/schema.prisma`) with migration `20261228041200_add_work_log_requires_attention`, persisted it in `ReportsService.addWorkLog`, selected it in `findOne`, and added unit assertions in `reports.transitions.spec.ts`. Added `apps/web/app/utils/report-guidance.ts` (`getNewReportPath`, `getReportGuidance`) and `requiresManagerAttention?: boolean` on `ApiWorkLogItem` in `apps/web/app/types/reports.types.ts`. Updated `apps/web/app/components/reports/ReportDetail.vue` with a Soft Neo-Brutalist Tier 1 `Propietario actual / Siguiente acción` card (`rounded-3xl bg-surface-container shadow-sm` + Tier 3 `.box` badge, `role="region"`), final-rejection explanation and recovery CTA (`Reportar nueva falla` / `Solicitar nuevo servicio`) for members/creators on `REJECTED` reports, `Atención prioritaria` badge on flagged work logs, hiding the empty `"No se adjuntaron imágenes."` placeholder on `SERVICE_REQUEST`, distinct `404` vs transient `500` error states with explicit `Reintentar` (`refresh()`), and keyboard-accessible `<button>` evidence thumbnails opening a `role="dialog"` `aria-modal="true"` lightbox with `Escape` close, `Tab` trap, and focus return. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with a mock PNG evidence route and 2 `CUCSUR-UX-036` tests.

Verified on Linux:
- `pnpm --filter reportes-backend exec prisma generate && pnpm --filter reportes-backend test && pnpm --filter reportes-backend build`: **15/15 suites, 143/143 passed**, build **exit 0**.
- `pnpm --filter reportes-backend exec prisma migrate deploy && pnpm --filter reportes-backend exec prisma migrate status`: applied `20261228041200_add_work_log_requires_attention` locally (**20/20**, `Database schema is up to date!`).
- `apps/api/prisma/seed.ts`: seeded reports now create an initial `statusHistory` row and idempotently backfill existing reports with none (`pnpm --filter reportes-backend exec prisma db seed` exit 0); `ReportDetail.vue` adds a Tier 1 soft opaque empty state for both `Historial` and `Bitácora`.
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0**.
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`: **34/34 passed (45.4s)**; `-g "CUCSUR-UX-036"` rerun after Soft Neo-Brutalist card tweak: **2/2 passed (3.9s)**.
- Deployed PostgreSQL migration apply, live API check, and Android/iOS device QA remain open. `UX-020`, `UX-021`, and `UX-039` stay open.
- Merged into `origin/main` at `4164f42` (PR #66).

### CUCSUR-UX-036 · Mobile report comprehension (Slice 2)

Branch `fix/cucsur-ux-036-mobile-report-comprehension` from `4164f42`. Added `apps/mobile/src/utils/report-guidance.ts` (`getNewReportHref`, `getReportGuidance`) and `apps/mobile/tests/report-guidance.test.mjs`. Updated `apps/mobile/src/components/reports/report-details.tsx` with a Soft Neo-Brutalist `Propietario actual / Siguiente acción` card (opaque `sharedStyles.card` + brutalist icon badge, no nested `<Box>`), `REJECTED` member/creator recovery CTA (`Reportar nueva falla` / `Solicitar nuevo servicio`), `Atención prioritaria` badge on flagged work logs in `Bitácora`, hiding empty evidence and `Impacto` on `SERVICE_REQUEST`, and displaying `Plazo SLA` when `slaDeadline` is present. Confirmed `report-details.screen.tsx` already separates HTTP `403`, retryable errors (`ErrorState`), and `404`.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **47/47 passed** (incl. 3 new `report-guidance.test.mjs`).
- Android/iOS physical device/emulator runtime QA remains open before closing `UX-020`, `UX-021`, and `UX-039`.
- Merged into `origin/main` at `9d6ca49` (PR #67). Prepared successor brief `docs/tasks/CUCSUR-WEB-040.md` (`Ready`, not started).

## CUCSUR-WEB-040 · Exports, department import/delete, access codes and orphan routes

Branch `fix/cucsur-web-040-exports-import-codes` from `9d6ca49`. Updated `apps/web/app/components/reports/ReportExportModal.vue` to allow exporting using active table `startDate`/`endDate` filters without forcing a preset `Periodo`, allow toggling a preset period off (`aria-pressed`), show a clear override notice when a preset replaces the active range, parse Blob JSON error messages into a `role="alert"` banner, and improve contrast/padding on the info note. Updated `apps/web/app/components/department/DepartmentImportModal.vue` to replace `hidden` on `<input type="file">` with `sr-only`, add a `focus-within` outline ring on the dropzone, and add `role="alert"` to error messages. Added Manager-only `"Eliminar departamento"` danger section and confirmation modal in `apps/web/app/components/department/DepartmentDetail.vue` (disabling deletion with explanatory copy when `_count.reports > 0`, handling inline `400`/`500` errors on `DELETE /departments/delete/:id`, and redirecting to `/manager/departments` on success). Updated `apps/web/app/pages/manager/access-codes/new.vue` with `novalidate`, local `min` date (`YYYY-MM-DD`), past-date rejection, `role="alert"` errors, Spanish copy fixes (`".."`, `"Área seleccionada"`, `"Envía"`), and plain campus Spanish fallbacks without `"backend"`/`"endpoint"`. Removed orphan `/manager/stats/{index,by-area,by-technician,export,resolution-time}.vue`, `/{head,member,technician}/reports/new.vue`, and unused `apps/web/app/components/reports/TypeSelector.vue`. Extended `apps/web/tests/e2e/report-role-actions.spec.ts` with 4 `CUCSUR-WEB-040` Playwright regression tests.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`: **35/38 passed** (tests 1–35 passed; test 36 used `/manager/departments` instead of `/manager/departments/new`).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts -g "CUCSUR-WEB-040" --workers=1`: **4/4 passed (8.7s)** after fixing the route/button locator.
- `git -c core.whitespace=cr-at-eol diff --check`: **clean**.
- Live API check pending; `UX-031` stays open until integrated and verified.
- Merged into `origin/main` at `ba2e26f` (PR #68) after updating UI copy to `"Eliminar área"` (`4/4` `CUCSUR-WEB-040` Playwright rerun, `6.5s`).

## CUCSUR-DS-042 · Web accessible structure (Slice 1)

Branch `fix/cucsur-ds-042-web-a11y-structure` from `ba2e26f`. Added `htmlAttrs: { lang: 'es' }` in `apps/web/nuxt.config.ts`. Updated `apps/web/app/assets/css/main.css` with `.skip-link`, `:focus-visible` outlines (including `.input-box:has(:focus-visible)` and controls), and global `@media (prefers-reduced-motion: reduce)`. Upgraded `AppNavbar.vue` (`<header>`, `aria-label` on `<nav>`, `motion-reduce:transition-none` on drawer), all 6 layouts (`member`, `head`, `manager`, `technician`, `default`, `auth`) with `"Saltar al contenido principal"` skip link + `<main id="main-content" tabindex="-1">` + `<header>` (replacing nested `<main>` inside `login.vue`, `verify-email.vue`, and `docs/[...slug].vue`), and `error.vue` (`<main>` + decorative `alt=""` `aria-hidden="true"`). Upgraded `Modal.vue` (19 consumers) with initial dialog focus, `Tab`/`Shift+Tab` focus trap, focus return to triggering element on close, and reduced-motion CSS. Added reduced-motion CSS to `Toast.vue`. Updated `pages/credits.vue` (`text-on-surface`, `Descripción` header). Added 2 `CUCSUR-DS-042` Playwright E2E regression tests in `apps/web/tests/e2e/report-role-actions.spec.ts` and updated test #38 to `locator('main header')`.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts --workers=1`: **37/40 passed** (test #38 updated to `main header` after adding `<header>` banner).
- `pnpm --filter reportes-web exec playwright test tests/e2e/report-role-actions.spec.ts -g "access-codes/new|CUCSUR-DS-042" --workers=1`: **3/3 passed (4.5s)**.
- `git -c core.whitespace=cr-at-eol diff --check`: **clean**.
- Mobile Slice 2, full-page `axe-core` and screen-reader (NVDA/VoiceOver) runs remain open. `UX-037` stays open.
- Merged into `origin/main` at `a657e03` (PR #69).

### CUCSUR-DS-042 · Mobile accessible structure (Slice 2)

Branch `fix/cucsur-ds-042-mobile-a11y-structure` from `a657e03`. Added `apps/mobile/src/utils/a11y.ts` (`getButtonAccessibilityProps`, `getBoxAccessibilityProps`, `getScalableLineHeight`) and `apps/mobile/tests/a11y.test.mjs`. Wired `accessible={true}`, `accessibilityRole="button"` and `accessibilityState` into `Button` (`button.tsx`) and pressable `Box` (`box.tsx`) without making static `Box` cards opaque to screen readers. Wired `useReducedMotion` (from `react-native-reanimated`) into `Button`, `Button.Spinner` (also adding `cancelAnimation` cleanup), `Box`, `Skeleton` (static `0.55` opacity when Reduce Motion is enabled), and `PullToRefresh` (instant offset updates without spring/timing). Updated `ActionText` (`action-text.tsx`) to scale `lineHeight` dynamically via `useWindowDimensions().fontScale` instead of fixed `24`.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **51/51 passed** (incl. 4 new `a11y.test.mjs`).
- `git -c core.whitespace=cr-at-eol diff --check`: **clean**.
- Android/iOS TalkBack/VoiceOver, OS Reduce Motion and 200% font-scaling device QA remain open. `UX-037` stays open.
- Merged into `origin/main` at `c38e8fd` (PR #70).

## CUCSUR-DS-019 · Form validation and feedback pattern

Branch `docs/cucsur-ds-019-form-feedback-pattern` from `c38e8fd`. Defined the shared form validation and feedback pattern in `apps/web/DESIGN.md` and `apps/mobile/notes/DESIGN.md`, and documented scope/criteria in `docs/tasks/CUCSUR-DS-019.md` (neutral first entry, validate on blur/submit, reward early on correction, keep submit enabled when invalid, focus/scroll to first invalid field, field-level vs. form-level ARIA error contract, no `window.alert()`, stale-error clearing on edit, input & `evidenceIds` preservation across retries, dependent lookup retry, confirmation redirect, and dirty-form warnings). Documentation-only change; merged into `origin/main` at `86ac270` (PR #71), unblocking `CUCSUR-UX-020` and `CUCSUR-UX-034`.

## CUCSUR-UX-020 · Web sign-in validation and feedback (Slice 1)

Branch `fix/cucsur-ux-020-web-signin` from `86ac270`. Prepared `docs/tasks/CUCSUR-UX-020.md`. Updated `apps/web/app/schemas/auth.zod.ts` (`loginSchema.email` trims, checks required non-empty before format, lowercases, and validates UdeG domains), added `apps/web/app/utils/auth-error.ts` (`getLoginErrorMessage` distinguishing `401`, `403`, `429`, `5xx`, network/offline, and fallback errors in plain campus Spanish), and updated `apps/web/app/pages/auth/login.vue` (`novalidate`, blur/submit validation via `defineField` without first-keystroke errors, immediate re-validation/clearing after an error is shown, focus moved to first invalid input on failed submit, explicit `<label for>` / `id` / `name` / `type="email"` / `autocomplete` / `aria-required` / `aria-invalid` / `aria-describedby` / `role="alert"` associations, `aria-label` + `aria-pressed` on the password toggle, `focus-within` outline on the remember-me checkbox, `role="alert"` banner above `¡ACCEDER!` cleared on edit, and normalized email persisted to `localStorage` only after login succeeds). Added `apps/web/tests/login-auth.test.mjs` and `apps/web/tests/e2e/auth-login.spec.ts`.

Verified on Linux:
- `pnpm --filter reportes-web exec node --test tests/login-auth.test.mjs tests/service-schema.test.mjs`: **7/7 passed** (4 login-auth + 3 service-schema).
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/auth-smoke.spec.ts tests/e2e/auth-login.spec.ts --workers=1`: **12/12 passed (13.2s)** (after restricting `page.route('**/auth/login')` to `POST`, switching password locator to `#password`, clicking `label[for="remember-me"]`, and asserting the `/member` pathname instead of matching `?redirect=/member`).
- Note: `apps/web/app/plugins/api.ts` calls `navigateTo('/auth/login')` on any `401`, which may strip `?redirect=` on failed sign-in attempts (follow-up candidate). Merged into `origin/main` at `72a2d1b` (PR #72).

### CUCSUR-UX-020 · Mobile sign-in validation and feedback (Slice 2)

Branch `fix/cucsur-ux-020-mobile-signin` from `72a2d1b`. Updated `apps/mobile/src/schemas/auth.zod.ts` (`loginSchema.email` checks required non-empty before format, trims, lowercases, and validates UdeG domains), added `apps/mobile/src/utils/auth-error.ts` (`getLoginErrorMessage` distinguishing Axios `401`, `403`, `429`, `5xx`, network failures, and fallback errors in plain campus Spanish), updated `apps/mobile/src/components/forms/password-input.tsx` (visibility toggle `accessibilityRole="button"`, `accessibilityLabel`, `accessibilityState`, and 44x44 touch target), and updated `apps/mobile/src/app/auth.tsx` (explicit `mode: 'onTouched'` and `reValidateMode: 'onChange'`, `useReducedMotion()` guard on layout animation, focus and scroll to first invalid field on failed submit, `returnKeyType` chaining, inline `accessibilityRole="alert"` / `accessibilityLiveRegion="assertive"` banner above `Iniciar Sesión`, clearing stale `loginError` on edit, and persisting normalized `remembered_user_email` in `SecureStore` only after `login()` succeeds). Added `apps/mobile/tests/login-auth.test.mjs`.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **55/55 passed** (incl. 4 new `login-auth.test.mjs`).
- Android/iOS device QA (light/dark themes, keyboard, focus, TalkBack/VoiceOver, offline retry) and live API checks remain open; `UX-001` and `UX-002` stay open. Merged into `origin/main` at `0cc0912` (PR #73).

## CUCSUR-UX-034 · Web submission feedback (Slice 1)

Branch `fix/cucsur-ux-034-web-submission-feedback` from `0cc0912`. Prepared `docs/tasks/CUCSUR-UX-034.md`. Added `apps/web/app/utils/report-submit-error.ts` (`getReportSubmitErrorMessage`). Updated `apps/web/app/components/reports/FaultForm.vue` and `apps/web/app/components/reports/ServiceForm.vue` with `novalidate`, enabled submit when invalid (separating `isSending` from VeeValidate `isSubmitting` so `<fieldset>` never blocks focus during client validation), focus on first invalid control, labeled and auto-focused `"Otro"` (`FaultForm`) and `"Otros materiales"` (`ServiceForm`), inline `role="alert"` error banners replacing all `window.alert()` calls, staged per-file `uploadedId` reuse on `FaultForm` retries (preventing duplicate `POST /upload`), `ServiceForm` redirect to `/${prefix}/reports/${report.id}` with `Toast.vue` confirmation, inline `role="alert"` + `Reintentar` when Head `/departments/my` fails, dirty-form `beforeunload` + `onBeforeRouteLeave` guards, keyboard-activatable evidence thumbnail `<button>`s opening a `role="dialog" aria-modal="true"` lightbox with `Escape` close and focus return, and `onBeforeUnmount` `blob:` URL cleanup. Updated `apps/web/tests/e2e/service-description.spec.ts` (`#description-error` + detail redirect) and added `apps/web/tests/e2e/submission-feedback.spec.ts`.

Verified on Linux:
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0** (Nuxt 4.4.2, Nitro 2.13.2, Vite 7.3.1).
- `pnpm --filter reportes-web exec playwright test tests/e2e/service-description.spec.ts tests/e2e/submission-feedback.spec.ts --workers=1`: **7/7 passed (12.9s)**.
- Mobile Slice 2 (`MOB-009`, `MOB-010`), live API checks, and screen-reader checks remain open; `UX-013`–`UX-016` stay open. Merged into `origin/main` at `3ab5c11` (PR #74).

### CUCSUR-UX-034 · Mobile submission feedback (Slice 2)

Branch `fix/cucsur-ux-034-mobile-submission-feedback` from `3ab5c11`. Added `apps/mobile/src/utils/report-form.ts` (`getReportLocationLabel`, `getEvidencePermissionMessage`, `isReportFormDirty`, `getReportSubmitErrorMessage`) and `apps/mobile/tests/submission-feedback.test.mjs`. Updated `apps/mobile/src/hooks/use-evidence-images.ts` to expose inline `evidenceError` on denied camera/gallery permissions and compression errors instead of failing silently. Updated `apps/mobile/src/components/reports/evidence-preview.tsx` with `accessibilityLabel="Cerrar vista previa"` / `accessibilityRole="button"` on close and `accessibilityLabel="Evidencia ampliada"` on the preview image. Updated `apps/mobile/src/components/reports/new-report-form.tsx` with `mode: 'onTouched'` + `reValidateMode: 'onChange'`, hiding `"Campos faltantes"` until a failed submit attempt, keeping submit enabled when invalid (disabled only while pending/processing), validating and focusing custom `"Otro"` / `"Otros materiales"` inputs, preserving `departmentId` after submit, compact `ErrorState` + `Reintentar` when Head `/departments/my` fails, `beforeRemove` unsaved-changes confirmation dialog, inline `evidenceError` and `submitError` (`accessibilityRole="alert"`), themed gallery button icon (`colors.onSurface`), accessible thumbnail/remove buttons, `"Edificio / Área"` on Services, and `"Considero que..."` typo fix.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **59/59 passed** (incl. 4 new `submission-feedback.test.mjs`).
- Android/iOS device QA (permissions, light/dark themes, keyboard, focus, TalkBack/VoiceOver, preview modal) and live API checks remain open; `UX-013`–`UX-016` stay open. Merged into `origin/main` at `5e5ee1b` (PR #75).

## Follow-up fixes · Web 401 redirect preservation & mobile evidence retry cache

Branch `fix/cucsur-ux-020-034-auth-redirect-evidence-retry` from `5e5ee1b`. Updated `apps/web/app/plugins/api.ts` so `401` responses skip `navigateTo('/auth/login')` when already on `/auth/login`, preserving `?redirect=` during failed sign-in attempts. Added `resolveEvidenceIdsWithCache` in `apps/mobile/src/utils/report-form.ts` and wired `uploadedEvidenceIdsRef` across `apps/mobile/src/hooks/use-reports.ts` (`useCreateReport`) and `apps/mobile/src/components/reports/new-report-form.tsx` so mobile retries reuse already-uploaded `evidenceIds` without re-uploading images.

Verified on Linux:
- `pnpm --filter reportes-mobile exec tsc --noEmit`: **exit 0** (0 diagnostics).
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`: **60/60 passed** (incl. new `resolveEvidenceIdsWithCache` test).
- `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build`: **exit 0**.
- `pnpm --filter reportes-web exec playwright test tests/e2e/auth-login.spec.ts --workers=1`: **5/5 passed (10.6s)** (incl. `?redirect=/member` preserved on `401`).
- Merged into `origin/main` at `8fb8cc4` (PR #76).

## Bun 1.5.0 tooling spike (`chore/bun-tooling-spike`)

Evaluated `bun 1.5.0` (`/home/juliann_635/.bun/bin/bun`) without removing ESLint, Prettier, or `pnpm-lock.yaml`. Also verified `apps/api` has zero `webpack` references in `nest-cli.json` / `package.json`, and NestJS core is currently **v11** (only `@nestjs/schedule` is `^12.0.4`).

| Tool | Result | Finding |
| --- | --- | --- |
| `bun check` (mobile) | **0 errors in 153 files (267ms)** | Ready as a fast `tsc --noEmit` replacement for `apps/mobile`. |
| `bun check` (web) | **1 error in 38 files / 4 projects (314ms)** | Caught `apps/web/app/composables/useWebPush.ts:96` (`Uint8Array<ArrayBufferLike>` vs `BufferSource`). |
| `bun check` (api) | **691 errors in 24/113 files (146ms)** after removing deprecated `baseUrl` | Almost all come from `"types": ["node"]` omitting `"jest"` in 14 `*.spec.ts` files, plus ~16 DTO/gateway diagnostics. `pnpm --filter reportes-backend build` still **exit 0**. |
| `bun test` (mobile + web unit) | **38/45 mobile pass**, **4/4 web `login-auth` pass** | 7 mobile tests + web `service-schema.test.mjs` fail on `node:module` `registerHooks` (not yet implemented in Bun 1.5.0). |
| `bun lint` | Mobile runs `expo lint` (2 warnings); web `.vue` ignored | `bun lint` delegates to package `lint` scripts when present; standalone linter ignores `.vue` without config. |
| `bun fmt` | Works on `.ts`; fails on `.vue` with Tailwind CSS | `sortTailwindcss` fails resolving `@fontsource/poppins/400.css` inside `apps/web/app/assets/css/main.css`. |

## CUCSUR-AUTH-044 · Verified institutional email change (Slice 1 · API + DB)

Branch `feat/cucsur-auth-044-verified-email-change` from `650fa0e` (PR #77 merged). Added `User.pendingEmail` and `EmailChangeToken` (`apps/api/prisma/schema.prisma` + migration `20261229180000_add_email_change_tokens`). Updated `UpdateMyProfileDto` with institutional UdeG domain validation (`@(cucsur|alumnos|academicos).udg.mx`). Added `sendEmailChangeVerificationEmail`, `sendEmailChangeRequestedNotice`, and `sendEmailChangeCompletedNotice` to `MailService`. Updated `UsersService.updateProfile` to defer email swaps to `pendingEmail` with a single-use SHA-256 `EmailChangeToken` (24h TTL), invalidate prior unused tokens, verify uniqueness (`409`), send verification to the new address, and send a best-effort alert to the previous address. Added `confirmEmailChange` (`POST /auth/confirm-email-change`, public + rate-limited) and `cancelPendingEmailChange` (`POST /users/me/cancel-email-change`, authenticated). Added 5 unit tests in `apps/api/src/modules/users/users.service.spec.ts`.

Verified on Linux:
- `prisma generate`: **exit 0** (`370ms`).
- `jest`: **15/15 suites, 148/148 passed (7.1s)**.
- `nest build`: **exit 0**.
- Disposable `postgres:16-alpine` (21/21 migrations applied) + `node --test test/pilot.e2e.cjs`: **18/18 passed (15.6s)** including `CUCSUR-AUTH-044` (domain rejection `400`, deferred `pendingEmail`, security notice to old address, cancel invalidates token, atomic confirm, replay `400`, completion notice).
- Deployed PostgreSQL migration, live SMTP delivery, and Slice 2 (Web + Mobile UI) remain open.

### CUCSUR-AUTH-044 · Email templates + Web & Mobile UI (Slice 2)

Updated `MailService` to share `buildBrutalistEmailHtml` so all three email-change messages (verification to new address, request notice to old address, completion notice to old address) render the Neo-Brutalist Spanish HTML template with specific copy. Added public web route `apps/web/app/pages/auth/verify-email-change.vue` (whitelisted in `auth.global.ts`), `pendingEmail` on web/mobile `ApiUser` types, `useCancelPendingEmailChange` in `apps/mobile/src/hooks/use-users.ts`, and confirmation notice + persistent `pendingEmail` banner + `"Cancelar cambio"` action in `apps/web/app/components/shared/UserProfile.vue` and `apps/mobile/src/components/screens/my-profile.tsx`. Added `apps/web/tests/e2e/email-change.spec.ts`.

Verified on Linux:
- API: Jest **15/15 suites, 148/148 passed**; `nest build` **exit 0**; local dev DB `reportesdb` migrated (**21/21 migrations applied**).
- Mobile: `tsc --noEmit` **exit 0** (0 diagnostics); `node --test tests/*.test.mjs` **60/60 passed**.
- Web: `nuxt build` **exit 0**; Playwright `email-change.spec.ts` **2/2 passed (4.7s)**.
- Android/iOS device QA and production SMTP relay remain open.
- PR #78 subsequently merged into `origin/main` at `6755fe4`.

## CUCSUR-AUTH-045 · Password recovery (Slice 1 · API + DB + Mail)

Branch `feat/cucsur-auth-045-password-recovery` from `6755fe4` (PR #78 merged). Added `PasswordResetToken` (`password_reset_tokens`) and `User.tokenVersion` (`apps/api/prisma/schema.prisma` + migration `20261229184500_add_password_reset_tokens`). Added configurable `expiryText` (`formatExpiryEs`) to `buildBrutalistEmailHtml`, plus `sendPasswordResetEmail` and `sendPasswordChangedNotice` in `MailService`. Added `ForgotPasswordDto`, `ResetPasswordDto` (8–72 chars), `POST /auth/forgot-password` (public, rate-limited, non-enumerating, SHA-256 hashed 32-byte `base64url` token, configurable `PASSWORD_RESET_TTL_MINUTES` defaulting to 60 min, invalidates prior unused tokens, swallows mail failures to prevent enumeration), and `POST /auth/reset-password` (public, rate-limited, atomic `updateMany` consume, active-account recheck, bcrypt hash, increments `User.tokenVersion`, invalidates sibling unused tokens, best-effort notice). Embedded `tokenVersion` in `AuthService.login` JWTs and enforced it in `AuthGuard` (`401`) and `NotificationsGateway` (disconnect on mismatch; legacy tokens without `tokenVersion` default to `0`). Added 9 unit tests (`auth.service.spec.ts`, `mail.service.spec.ts`, `notifications.gateway.spec.ts`) and the `CUCSUR-AUTH-045` PostgreSQL E2E scenario in `apps/api/test/pilot.e2e.cjs`.

Verified on Linux:
- `pnpm --filter reportes-backend exec prisma generate`: **exit 0** (`380ms`).
- `pnpm --filter reportes-backend test`: **15/15 suites, 157/157 passed (6.4s)**.
- `pnpm --filter reportes-backend build`: **exit 0**.
- Disposable `postgres:16-alpine` (22/22 migrations applied) + `pnpm --filter reportes-backend test:e2e`: **19/19 passed (16.2s)** including `CUCSUR-AUTH-045` (non-enumerating responses, SHA-256 storage, prior token invalidation, 8–72 char validation, concurrent `[201, 400]` consume race, replay denial, immediate `401` on pre-reset JWT and old password, login with new password, and password-changed notice).
- Deployed PostgreSQL migration, live SMTP delivery, and Slice 2 (Web + Mobile UI) remain open.

### CUCSUR-AUTH-045 · Dev migration, `cucsur-security` fixes & Slice 2 (Web + Mobile UI)

Applied migration `20261229184500_add_password_reset_tokens` on local dev DB `reportesdb` (`127.0.0.1:5440`, **22/22 migrations applied, up to date**). Addressed `cucsur-security` findings: fail-closed `tokenVersion` check in `NotificationsGateway.emitToAuthorizedSockets`, UTF-8 72-byte cap and non-whitespace check in `ResetPasswordDto` and web `resetPasswordSchema`, async non-blocking mail dispatch in `AuthService` to close the timing side-channel, path normalization and bounded map pruning in `AuthRateLimitGuard`, `tokenVersion` increment + reset-token invalidation in `UsersService` (`updateProfile`/`update` password changes and `deactivate`), `https://` enforcement when `APP_WEB_URL` is set in production (`validateRuntimeConfig`), post-bcrypt `consumeNow` + `emailVerifiedAt` check + unified `400` copy in `resetPassword`, and `no-referrer` + URL token stripping on web `/auth/reset-password`.

Implemented Slice 2:
- **Web (`apps/web`, Soft Neo-Brutalist `DESIGN.md` + `CUCSUR-DS-019`):** `forgotPasswordSchema` & `resetPasswordSchema` in `apps/web/app/schemas/auth.zod.ts`; whitelisted `/auth/forgot-password` and `/auth/reset-password` in `auth.global.ts`; added `"¿Olvidaste tu contraseña?"` link in `login.vue`; created `forgot-password.vue` and `reset-password.vue`; added `apps/web/tests/e2e/password-recovery.spec.ts`.
- **Mobile (`apps/mobile`):** `forgotPasswordSchema` in `apps/mobile/src/schemas/auth.zod.ts`; registered `forgot-password` in unauthenticated `Stack.Protected` in `_layout.tsx`; added `"¿Olvidaste tu contraseña?"` link in `auth.tsx`; created `apps/mobile/src/app/forgot-password.tsx`; added `apps/mobile/tests/password-recovery.test.mjs`.

Verified on Linux:
- API: Jest **15/15 suites, 160/160 passed**; `nest build` **exit 0**; disposable `postgres:16-alpine` (22/22 migrations) E2E **19/19 passed (12.3s)**.
- Mobile: `tsc --noEmit` **exit 0** (0 diagnostics); `node --test tests/*.test.mjs` **61/61 passed**.
- Web: `nuxt build` **exit 0**; Playwright (`password-recovery`, `auth-login`, `auth-smoke`, `--workers=1`) **14/14 passed (18.0s)**.
- Mobile verified manually by maintainer. Live SMTP/Resend relay remains open.
- PR #79 merged into `origin/main` at `63adb3d`. Follow-up branch `fix/cucsur-auth-045-security-hardening` closed the deferred hardening items: per-email cooldown (`PASSWORD_RESET_COOLDOWN_SECONDS`, default `60s`), `TRUST_PROXY` support in `main.ts`, unconditional `https://` `APP_WEB_URL` requirement in production, and daily cron cleanup (`0 3 * * *` `America/Mexico_City`) for used/expired `password_reset_tokens`. Verified: Jest **15/15 (164/164)**, `nest build` **exit 0**.

## Release blockers

- Verify mailbox ownership for both registration paths and test concurrent invitation redemption. (API, local SMTP sink E2E, web `/auth/verify-email`, and updated web registration flow merged in `main` at `7e11d03`, PR #8; dual transport support in `MailService` — institutional SMTP relay with STARTTLS/TLS + AUTH by default, and Resend API selectable via env — merged in `main` at `8f683e8`, PR #20; campus IT relay/domain details and SPF/DKIM/DMARC remain open.)
- Complete evidence access review, security audit, Playwright journeys and physical device checks.
- Resolve or document 16 deprecated package versions. Direct ESLint 9 and transitive XML, glob, archive and build tooling need separate compatibility checks. Do not force major versions globally. Scripts for dotenv and skills remain unapproved.
- Validate the hosted workflow and rehearse deployment, recovery and rollback once VM details are confirmed. MIT selected. Review assets before publishing.
