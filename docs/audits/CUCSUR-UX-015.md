# CUCSUR-UX-015 · Experience review

**Review · [Session 14 synthesis](#session-14-synthesis) at `c58f362`.** [Scope and completion criteria](../tasks/CUCSUR-UX-015.md). Pending means no runtime evidence yet. Inspection establishes source behavior only.

## Coverage baseline

Denominators count unique in-scope user-facing surfaces per client at revision `c58f362` on branch `docs/cucsur-ux-015-audit-scope`. Web and mobile share `B01`–`B14`, `B19`–`B20`; mobile also exposes partial `B15`/`B16` surfaces while `B17`–`B18` remain web-only per [reporting rules](../product/REPORTING.md). Android and iOS share the 24 mobile surfaces (including platform-specific native alerts in `alert-component/index.{android,ios}.tsx`) and are tracked separately for runtime verification.

| Target | In scope | Source inventory inspected | Runtime complete | Partial or blocked | Revision |
| --- | --- | --- | --- | --- | --- |
| Web | 36 (`WEB-001`–`WEB-036`) | 36 / 36 | 0 / 36 | 36 / 36 | `c58f362` |
| Android | 24 (`MOB-001`–`MOB-024`) | 24 / 24 | 0 / 24 | 24 / 24 | `c58f362` |
| iOS | 24 (`MOB-001`–`MOB-024`) | 24 / 24 | 0 / 24 | 24 / 24 | `c58f362` |

Source file reconciliation totals at `c58f362`:

- **Web (`apps/web/app`)**: 63 page files (`pages/`), 6 layouts (`layouts/`), 1 global middleware (`middleware/auth.global.ts`), 1 root shell (`app.vue`), 1 error page (`error.vue`), 1 client plugin (`plugins/notifications.client.ts`), 1 service worker (`service-worker/sw.ts`), 5 composables (`composables/`), 43 components (`components/`, excluding `avatar/parts/`). All 63 page files and 43 components are reconciled below.
- **Mobile (`apps/mobile/src`)**: 47 route/layout files (`app/`), 47 component files (`components/`, including 4 platform files in `alert-component/`), 2 contexts (`context/`), 8 hooks (`hooks/`), 1 URL scheme (`reportesmobile` in `app.json`). All 47 route files and 47 component files are reconciled below.

## Session 01 inventory

### Web in-scope surfaces (`WEB-001`–`WEB-036`)

| Surface ID | Block | Client and roles | Route or trigger | Source and shared controls | Journey and states | Scope and rationale | Inspection evidence | Runtime evidence and gaps |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WEB-001 | B01 | Web · All roles | `/auth/login` | `pages/auth/login.vue`, `layouts/auth.vue`, Zod login schema | Sign-in, remember email (`localStorage`), password toggle, loading, field & API errors | In scope · Primary web auth entry | Inspected (`c58f362`); UX-001, UX-002; no forgot-password link | Partial · Session 02 |
| WEB-002 | B02 | Web · Member (public) | `/auth/register` | `pages/auth/register.vue`, `layouts/auth.vue` | 3-step wizard (identity → optional dept / enrollment code → password) + verification sent; dept load/retry | In scope · Public member onboarding | Inspected (`c58f362`) | Partial · Session 02 |
| WEB-003 | B02 | Web · Head, Technician | `/auth/register-with-code` | `pages/auth/register-with-code.vue`, `layouts/auth.vue` | 2-step staff wizard (code validation → identity + tech specialties + password) + verification sent | In scope · Staff invitation onboarding | Inspected (`c58f362`) | Partial · Session 02 |
| WEB-004 | B02 | Web · All roles | `/auth/verify-email` | `pages/auth/verify-email.vue`, `layouts/auth.vue` | 4 states (`verifying`, `success` + `reportesmobile://auth` on `<sm`, `error`, `missing`) + resend form | In scope · Email ownership verification | Inspected (`c58f362`) | Partial · Session 02 |
| WEB-005 | B03 | Web · All roles | Role navbar, mobile drawer, settings popover, footer | `layouts/{member,head,technician,manager}.vue`, `AppNavbar.vue`, `Footer.vue`, `middleware/auth.global.ts` | Role menus, mobile drawer, theme `<select>`, 2-step logout, bell link, footer | In scope · Core navigation chrome | Inspected (`c58f362`); raw `<a href>` on bell/profile, no unread badge, 6 dead `#` footer links, unused `isLinkActive` in technician layout | Partial · Session 03 |
| WEB-006 | B04, B08 | Web · Member | `/member` | `pages/member/index.vue`, `StatCard`, `ReportCard`, `TableColumnFilter`, `TableColumnDateFilter`, `Pagination`, `EmptyState`, `ErrorState` | Member home + own Faults/Services list, KPIs, URL-synced search/filters, loading/empty/error/retry | In scope · Member primary surface | Inspected (`c58f362`); broken EmptyState CTA `/member/new-service` (L503, L790); fault-only stats on Services; stats error falls back to 0 | Partial · Sessions 03, 04 & 06 (UX-005, UX-009, UX-010, UX-019) |
| WEB-007 | B04, B08, B10 | Web · Department head | `/head` | `pages/head/index.vue`, `useHeadedDepartments`, `StatCard`, `ReportCard`, table filters, `Pagination`, `EmptyState`, `ErrorState` | Head approval panel, multi-dept pill switcher + pending counts, KPIs, Faults/Services tabs, filters | In scope · Head primary surface | Inspected (`c58f362`); stats & `/departments/my` errors fall back to 0 / empty; multi-dept pending badges not refreshed after decision (`UX-024`) | Partial · Sessions 04, 06 & 07 (UX-009, UX-019, UX-024) |
| WEB-008 | B04, B08, B12 | Web · Technician | `/technician` | `pages/technician/index.vue`, `StatCard`, `ReportCard`, table filters, `Pagination`, `EmptyState`, `ErrorState` | Assigned tasks + `APPROVED` specialty previews, KPIs, Faults/Services tabs, filters | In scope · Technician primary surface | Inspected (`c58f362`); mixes `APPROVED` previews without badge (`UX-011`); no reopened indicator (`UX-029`); fault-only stats on Services (`UX-010`); stats error → 0 (`UX-009`) | Partial · Sessions 04, 06 & 09 |
| WEB-009 | B04 | Web · Manager | `/manager` | `pages/manager/index.vue`, `StatCard` | Manager home dashboard, 4 KPI cards, bottom Sedes/Periodo controls | In scope · Manager landing surface | Inspected (`c58f362`); UX-003 (4 hardcoded `"0"` KPIs, unwired/unlabeled filter controls, 0 API calls) | Partial · Session 04 (UX-003 confirmed); continue a11y/theme in 12 |
| WEB-010 | B05 | Web · All roles | `/{member,head,technician,manager}/profile` | `pages/{role}/profile.vue`, `UserProfile.vue`, `UserProfileSkeleton`, `AvatarEditorModal`, `PushNotificationToggle` | View profile, inline name/email/password edit, avatar editor modal, Web Push toggle + test push | In scope · Self profile & preferences | Inspected (`c58f362`); UX-033 (P1 `saveProfile` swallows 500 and silently exits edit mode; avatar save error swallowed; camera btn lacks `aria-label`) | Partial · Session 11 |
| WEB-011 | B06 | Web · All roles | `/{member,head,technician}/reports/new-fault`, `/manager/reports/faults/new` | `FaultForm.vue`, role wrapper pages | Create fault, category/subject/impact/sede/location, multi-dept select (Head), max-2 images + lightbox | In scope · Fault submission | Inspected (`c58f362`); UX-014 (`alert()` + re-upload on retry), UX-015 (disabled submit, unlabeled `Otro`, silent dept 500, no unsaved guard), UX-016 (lightbox keyboard/ARIA) | Partial · Session 05 |
| WEB-012 | B07 | Web · All roles | `/{member,head,technician}/reports/new-service`, `/manager/reports/services/new` | `ServiceForm.vue`, role wrapper pages | Create service request, category/subject/sede/location, multi-dept select (Head) | In scope · Service submission | Inspected (`c58f362`); UX-012 (P1 optional schema vs required API), UX-013 (role-root redirect without toast), UX-014 (`alert()`), UX-015 (no custom input for `Otros materiales`) | Partial · Session 05 |
| WEB-013 | B03, B06, B07 | Web · Member, Head | `/member/reports/new`, `/head/reports/new` | `TypeSelector.vue`, wrapper pages | Two-card chooser between new fault and new service | In scope · Alternate creation entry (unlinked in nav) | Inspected (`c58f362`); unlinked from navbars | Partial · Sessions 03 & 05 (both cards verified) |
| WEB-014 | B08, B12 | Web · Technician | `/technician/history` | `pages/technician/history.vue`, `ReportCard`, table filters, `EmptyState`, `ErrorState` | Closed/cancelled technician history, Faults/Services tabs, filters | In scope · Technician history | Inspected (`c58f362`); UX-017 (P1 unresolved `<BasePagination>` + full non-historical status dropdown), UX-019 | Partial · Sessions 06 & 09 |
| WEB-015 | B08, B11, B18 | Web · Manager | `/manager/reports/faults` | `pages/manager/reports/faults/index.vue`, `StatCard`, `ReportChartsSkeleton`, `ReportExportModal`, `ReportCard`, table filters, `Pagination` | Active faults queue, KPIs, collapsible charts, inline priority select, export modal, filters | In scope · Manager faults queue | Inspected (`c58f362`); UX-009, UX-014, UX-019, UX-027, UX-031 (`ReportExportModal` drops table date filter & hides blob 500 msg) | Partial · Sessions 06, 08 & 10 |
| WEB-016 | B08, B18 | Web · Manager | `/manager/reports/faults/history` | `pages/manager/reports/faults/history.vue`, `ReportExportModal`, `ReportCard`, table filters, `Pagination` | Historical faults (`CLOSED,CANCELLED,REJECTED`), breadcrumb, export modal | In scope · Manager faults archive | Inspected (`c58f362`); UX-019, UX-031 (`ReportExportModal`) | Partial · Sessions 06 & 10 |
| WEB-017 | B08, B11, B18 | Web · Manager | `/manager/reports/services` | `pages/manager/reports/services/index.vue`, `StatCard`, `ReportChartsSkeleton`, `ReportExportModal`, `ReportCard`, table filters, `Pagination` | Active services queue, KPIs, collapsible charts, export modal, filters | In scope · Manager services queue | Inspected (`c58f362`); UX-009, UX-019, UX-027, UX-031 (`ReportExportModal`) | Partial · Sessions 06, 08 & 10 |
| WEB-018 | B08, B18 | Web · Manager | `/manager/reports/services/history` | `pages/manager/reports/services/history.vue`, `ReportExportModal`, `ReportCard`, table filters, `Pagination` | Historical services (`CLOSED,CANCELLED,REJECTED`), breadcrumb, export modal | In scope · Manager services archive | Inspected (`c58f362`); UX-019 (subtitle says "fallas"), UX-031 (`ReportExportModal`) | Partial · Sessions 06 & 10 |
| WEB-019 | B09 | Web · Member | `/member/reports/:id` | `pages/member/reports/[id].vue`, `ReportDetail.vue`, `ReportDetailSkeleton`, `Modal` | Report detail, evidence lightbox, history timeline, Cancel modal (`PENDING_APPROVAL`) | In scope · Member report tracking | Inspected (`c58f362`); UX-018 (unconditional `/users/technician/list` 403), UX-020 (raw priority, service images card), UX-021 (no retry, lightbox a11y), UX-024 (rejection reason only in bottom timeline) | Partial · Sessions 06 & 07 |
| WEB-020 | B09, B10 | Web · Department head | `/head/reports/:id` | `pages/head/reports/[id].vue`, `ReportDetail.vue`, `Modal` | Report detail, Approve modal (optional comment), Reject modal (required reason 5–250 chars), Cancel (if creator) | In scope · Head fault decision | Inspected (`c58f362`); UX-018 (P1 Reject exposed on `APPROVED` fault → 403 + `/users/technician/list` 403), UX-020, UX-021, UX-023 (premature validation, shared errorMessage leak on Esc, no dialog ARIA/counter/toast) | Partial · Sessions 06 & 07 |
| WEB-021 | B09, B12 | Web · Technician | `/technician/reports/:id` | `pages/technician/reports/[id].vue`, `ReportDetail.vue`, `Modal` | Report detail or read-only `queuePreview`, Start/Resolve modals, WorkLog modal (`requiresManagerAttention`), History + Bitácora tabs | In scope · Technician execution | Inspected (`c58f362`); UX-018 (`/users/technician/list` 403), UX-020, UX-021 (reassigned 403 conflated with 500), UX-028 (WorkLog `sr-only` checkbox has no focus ring, unlabeled, no `/500` counter/toast), UX-029 (reopen reason buried in bottom timeline) | Partial · Sessions 06 & 09 |
| WEB-022 | B09, B11, B13 | Web · Manager | `/manager/reports/:id` | `pages/manager/reports/[id].vue`, `ReportDetail.vue`, `Modal` | Report detail, inline priority select, Approve/Reject, Assign/Reassign Technician modal, Start/Resolve/Close/Reopen/Cancel modals, History + Bitácora | In scope · Manager triage, assignment & verification | Inspected (`c58f362`); UX-018 (no Reject on `APPROVED` service), UX-020, UX-021, UX-023 (Approve→Reject error leak on Esc), UX-025 (reassign title/current tech/raw IDs), UX-026 (non-focusable tech cards, immediate 1-char error, disabled empty reopen, no toasts), UX-027 (`#priority` enabled on `CLOSED`) | Partial · Sessions 06 & 08 |
| WEB-023 | B14 | Web · All roles | `/{member,head,technician,manager}/notifications` + Socket toast + SW push | `NotificationsView.vue`, `NotificationCard`, `NotificationCardSkeleton`, `NotificationsEmptyState`, `ContextMenu`, `Modal`, `useNotifications.ts`, `sw.ts` | Notification list, mark read/all, delete/clear-all modal, real-time Socket toast, Web Push click routing | In scope · Cross-role notifications | Inspected (`c58f362`); UX-034 (`error` never rendered → EmptyState on 500; per-card actions right-click `@contextmenu` only; action errors swallowed; `sw.ts` hardcodes `/member/...`) | Partial · Session 11 |
| WEB-024 | B15 | Web · Department head | `/head/users` | `pages/head/users/index.vue`, `StatCard`, `UserCard`, `TableColumnFilter`, `Modal`, `Pagination` | Headed department members, multi-dept switcher, KPIs, filters, activate / deactivate modal | In scope · Head member directory | Inspected (`c58f362`); UX-019 (narrow filters) | Partial · Session 10 |
| WEB-025 | B15 | Web · Manager | `/manager/users` | `pages/manager/users/index.vue`, `StatCard`, `UserCard`, `TableColumnFilter`, `Modal`, `Pagination` | All users directory, 6 KPIs, role/status/specialty/dept filters, activate / deactivate modal | In scope · Manager user administration | Inspected (`c58f362`); UX-019 (narrow filters) | Partial · Session 10 |
| WEB-026 | B15 | Web · Head, Manager | `/{head,manager}/users/:id` | `UserDetail.vue`, `DepartmentSelectModal`, table filters, `Pagination` | User detail, inline Account/Role+Specialties/Dept edit (manager-gated), user's reports list | In scope · User profile administration | Inspected (`c58f362`); UX-030 (P1 `saveAccount` swallows HTTP 500 and silently exits edit mode) | Partial · Session 10 |
| WEB-027 | B15 | Web · Manager | `/manager/users/new` | `pages/manager/users/new.vue`, `DepartmentSelectModal` | Create user (role, dept, tech specialties), Zod validation | In scope · Manager user creation | Inspected (`c58f362`); unreachable `DEPARTMENT_HEAD` requester branch; inline validation & redirect verified | Partial · Session 10 |
| WEB-028 | B16, B10 | Web · Department head | `/head/my-department`, `/head/departments/:id` | `pages/head/my-department.vue`, `pages/head/departments/[id].vue`, `DepartmentDetail.vue`, `DepartmentCard`, `BannerSelectorModal`, `Modal` | Single-dept inline detail or multi-dept grid → detail, banner/settings edit (reports & members tables manager-only) | In scope · Head department management | Inspected (`c58f362`); UX-022 (P1 silent save 400/errors, wrong approval helper copy, unnecessary fetches), UX-024 (`DepartmentCard` hardcodes `/manager/users/:id`) | Partial · Sessions 07 & 10 |
| WEB-029 | B16 | Web · Manager | `/manager/departments` | `pages/manager/departments/index.vue`, `StatCard`, `DepartmentCard`, `Pagination` | Departments directory, 4 KPIs, search, Public/Private chips | In scope · Manager departments list | Inspected (`c58f362`) | Partial · Session 10 |
| WEB-030 | B16 | Web · Manager | `/manager/departments/:id` | `pages/manager/departments/[id].vue`, `DepartmentDetail.vue`, `BannerSelectorModal`, `DepartmentHeadSelectModal`, `Modal` | Department detail, banner & head selection modals, settings edit, reports & members tables | In scope · Manager department configuration | Inspected (`c58f362`); UX-022 (silent save errors), UX-031 (no Delete Department UI despite API route) | Partial · Session 10 |
| WEB-031 | B16 | Web · Manager | `/manager/departments/new` | `pages/manager/departments/new.vue`, `DepartmentHeadSelectModal`, `DepartmentImportModal` | Create department form + Excel bulk import modal (template download + upload) | In scope · Department creation & import | Inspected (`c58f362`); UX-031 (import `input[type=file]` has `display: none`, unreachable by keyboard) | Partial · Session 10 |
| WEB-032 | B17 | Web · Manager | `/manager/access-codes` | `pages/manager/access-codes/index.vue`, `StatCard`, table filters, `Toast`, `Pagination` | Access codes list, 4 KPIs, copy code, 2-click delete + undo toast, filters | In scope · Invitation code management | Inspected (`c58f362`); UX-030 (P1 delete swallows errors to console & skips stats refresh; unguarded clipboard write) | Partial · Session 10 |
| WEB-033 | B17 | Web · Manager | `/manager/access-codes/new` | `pages/manager/access-codes/new.vue`, `DepartmentSelectModal` | Generate Head/Technician invitation code, expiry date, post-creation copy view | In scope · Invitation code generation | Inspected (`c58f362`); UX-031 (date lacks `min`, generic `"Selecciona una opción..."` error, `".."` typo, dev error fallback) | Partial · Session 10 |
| WEB-034 | B03, B20 | Web · All roles | `/credits` | `pages/credits.vue`, `layouts/default.vue`, `Footer.vue` | Static attribution/credits page reached from footer (requires auth) | In scope · Linked public-facing credits | Inspected (`c58f362`); gated behind auth middleware, hardcoded `text-zinc-800`, empty `<th>`, no `<main>` (`UX-036`, `UX-037`) | Partial · Sessions 03 & 12 |
| WEB-035 | B19 | Web · All roles | Global error page, toasts, loading/empty/offline states | `app.vue`, `error.vue`, `Toast.vue`, `ErrorState.vue`, `EmptyState.vue`, `Skeleton.vue`, `usePwa.ts` | 404/error recovery, global toast, retry flows, expired session redirect, offline/PWA | In scope · Global state & recovery | Inspected (`c58f362`); UX-035 (`error.vue` broken `/member/new-fault` & `/member/new-service` confirmed stuck on 404; no offline banner; `usePwa.ts` unused; `Toast.vue` lacks `role="status"`/`aria-live` & dismiss) | Partial · Sessions 03 & 12 |
| WEB-036 | B20 | Web · All roles | Cross-surface design & accessibility | `assets/css/main.css`, `Chip`, `Pagination`, `Modal`, `StatCard`, `UserAvatar`, forms | Light/dark themes, responsive desktop/narrow viewports, Spanish copy, WCAG 2.2 AA (focus, labels, contrast, keyboard) | In scope · Cross-cutting design & a11y | Inspected (`c58f362`); UX-036 (P1 `.btn--secondary` 2.05:1, `.btn--danger` 2.78:1, `.input-error` 2.66:1, `.btn--primary` ~3.68:1), UX-037 (missing `<html lang>`, `<main>`, skip links, `:focus-visible`, reduced motion, dialog ARIA) | Partial · Session 12 |

### Mobile in-scope surfaces (`MOB-001`–`MOB-024`)

| Surface ID | Block | Client and roles | Route or trigger | Source and shared controls | Journey and states | Scope and rationale | Inspection evidence | Runtime evidence and gaps |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MOB-001 | B01 | Android, iOS · All roles | `/auth` | `src/app/auth.tsx`, `Input`, `PasswordInput`, `Checkbox`, `Button`, `ActionText`, `KeyboardAvoidingView` | Sign-in, remember email (`SecureStore`), inline error, links to register & resend | In scope · Primary mobile auth entry | Inspected (`c58f362`); UX-002; no forgot-password link | Blocked · Session 02, both OS |
| MOB-002 | B02 | Android, iOS · All roles | `/register`, `/register?resend=1` | `src/app/register.tsx`, `Select`, `Input`, `PasswordInput`, `Checkbox`, `Button`, `ActionText` | Multi-step wizard (`identity` → `affiliation` → `password` → `sent`) + staff code validation + resend mode | In scope · Mobile onboarding & resend | Inspected (`c58f362`) | Blocked · Session 02, both OS |
| MOB-003 | B03 | Android, iOS · All roles | Role tabs, `TopAppBar`, overflow menu, deep link `reportesmobile://` | `src/app/_layout.tsx`, `src/app/index.tsx`, role `_layout.tsx` & `(tabs)/_layout.tsx`, `CustomTabBar`, `DynamicTabButton`, `TopAppBar` | Role tab navigation, back button, conditional `+` button, bell, overflow menu (Mi perfil / Cerrar Sesión), `Stack.Protected` guards | In scope · Mobile navigation chrome | Inspected (`c58f362`); no unread badge on bell; immediate logout without confirm; no custom deep-link handler | Blocked · Session 03, both OS |
| MOB-004 | B04, B08 | Android, iOS · Member | `/(member)/(tabs)` | `src/app/(member)/(tabs)/index.tsx`, `StatCard`, `TabSwitcher`, `FilterDrawerBar`, `ReportCard`, `Pagination`, `PullToRefresh`, `EmptyState`, `Skeleton` | Member home + Faults/Services list, 2×2 KPIs, search, filter sheet, pagination | In scope · Member primary surface | Inspected (`c58f362`); UX-009 (error falls through to 0 + EmptyState), UX-010 (fault-only stats); no EmptyState CTA; typo `"Aquí esta"` | Blocked · Session 04, both OS |
| MOB-005 | B04, B08, B10 | Android, iOS · Department head | `/(head)/(tabs)` | `src/app/(head)/(tabs)/index.tsx`, `useMyDepartments`, `StatCard`, `TabSwitcher`, `FilterDrawerBar`, `ReportCard`, `Pagination`, `PullToRefresh` | Head home + multi-dept chips with pending counts, KPIs, Faults/Services, search, filter sheet | In scope · Head primary surface | Inspected (`c58f362`); UX-009 (error falls through to 0 + EmptyState), UX-024 (un-debounced search, pull-to-refresh omits `myDepartments`, `Todas` keeps page); typo `"Aquí esta"` | Blocked · Sessions 04 & 07, both OS |
| MOB-006 | B04, B08, B12 | Android, iOS · Technician | `/(technician)/(tabs)` | `src/app/(technician)/(tabs)/index.tsx`, `StatCard`, `TabSwitcher`, `FilterDrawerBar`, `ReportCard`, `Pagination`, `PullToRefresh` | Technician home (`ASSIGNED,IN_PROGRESS,RESOLVED,APPROVED`), KPIs, Faults/Services, filter sheet | In scope · Technician primary surface | Inspected (`c58f362`); UX-009, UX-010, UX-011, UX-029 (un-debounced search, all 8 statuses in filter sheet, no reopened cue); Impact filter shown on Services | Blocked · Sessions 04 & 09, both OS |
| MOB-007 | B04 | Android, iOS · Manager | `/(manager)/(tabs)` | `src/app/(manager)/(tabs)/index.tsx` | Manager home tab (greeting only) | In scope · Manager landing surface | Inspected (`c58f362`); UX-004 (stub renders only `"Hola"`, 0 API calls, no home shortcut; alternate access via bottom tabs) | Blocked · Session 04, both OS |
| MOB-008 | B05 | Android, iOS · All roles | `/(member\|head\|technician\|manager)/my-profile` | `components/screens/my-profile.tsx`, `AvatarEditor`, `PasswordInput`, `Avatar`, `Tag` | Profile view, inline name/email/password edit, SVG avatar editor bottom sheet | In scope · Mobile self profile | Inspected (`c58f362`); UX-033 (unthemed dark-mode icons, icon-only tech specialty tags, no manual theme selector or push settings) | Blocked · Session 11, both OS |
| MOB-009 | B06 | Android, iOS · All roles | `/(member\|head\|technician)/(tabs)/new-fault`, `/(manager)/reports/new-fault` | `components/reports/new-report-form.tsx` (`FAULT`), `Select`, `BottomSheet` (camera/gallery), `EvidencePreviewModal` | Fault creation, category/subject/impact/sede/location, multi-dept select (Head), max-2 photos + preview | In scope · Mobile fault submission | Inspected (`c58f362`); UX-015 (initial red missing card, no stack unsaved guard), UX-016 (silent permission denial, white-on-white gallery icon in light mode, `"Consideró"` typo) | Blocked · Session 05, both OS |
| MOB-010 | B07 | Android, iOS · All roles | `/(member\|head\|technician)/(tabs)/new-service`, `/(manager)/reports/new-service` | `components/reports/new-report-form.tsx` (`SERVICE_REQUEST`), `Select` | Service request creation, category/subject/sede/location, multi-dept select (Head) | In scope · Mobile service submission | Inspected (`c58f362`); UX-012 (P1 `"Detalles (Opcional)"` sends `""` and fails API 400), UX-015 (`FIELD_LABELS` says `Edificio / Aula`, no stack unsaved guard) | Blocked · Session 05, both OS |
| MOB-011 | B08, B12 | Android, iOS · Technician | `/(technician)/(tabs)/history` | `src/app/(technician)/(tabs)/history.tsx`, `TabSwitcher`, `ReportCard`, `Pagination`, `PullToRefresh` | Closed/cancelled technician history, Faults/Services tabs, search (no filter drawer) | In scope · Technician history | Inspected (`c58f362`); UX-017 (no search debounce, no filter drawer, empty copy ignores search), UX-009 | Blocked · Session 06, both OS |
| MOB-012 | B08, B11 | Android, iOS · Manager | `/(manager)/(tabs)/faults` | `src/app/(manager)/(tabs)/faults.tsx`, `StatCard`, `FilterDrawerBar`, `ReportCard`, `Pagination`, `PullToRefresh` | Manager faults queue, horizontal KPIs, search, 5-facet filter sheet, `+` in `TopAppBar` | In scope · Manager faults queue | Inspected (`c58f362`); UX-009, UX-019 (mixes active + historical, no History archive) | Blocked · Session 06, both OS |
| MOB-013 | B08, B11 | Android, iOS · Manager | `/(manager)/(tabs)/services` | `src/app/(manager)/(tabs)/services.tsx`, `StatCard`, `FilterDrawerBar`, `ReportCard`, `Pagination`, `PullToRefresh` | Manager services queue, horizontal KPIs, search, 4-facet filter sheet, `+` in `TopAppBar` | In scope · Manager services queue | Inspected (`c58f362`); UX-009, UX-019 (mixes active + historical, no History archive) | Blocked · Session 06, both OS |
| MOB-014 | B09 | Android, iOS · Member | `/(member)/reports/:id` | `ReportDetailsScreen`, `ReportDetails`, `ReportTransitionSheet`, `EvidencePreviewModal` | Member report detail, evidence preview, history, Cancel transition sheet | In scope · Member report tracking | Inspected (`c58f362`); UX-020 (service shows images card & Impact row, no SLA), UX-021 (error shows "Reporte no encontrado") | Blocked · Session 06, both OS |
| MOB-015 | B09, B10 | Android, iOS · Department head | `/(head)/reports/:id` | `ReportDetailsScreen`, `ReportDetails`, `ReportTransitionSheet`, `EvidencePreviewModal` | Head report detail, Approve/Reject sheets, Cancel sheet (if creator) | In scope · Head fault decision | Inspected (`c58f362`); UX-018 (P1 `canReject` exposes Reject on `APPROVED` fault), UX-020, UX-021, UX-023 (error not cleared on typing, `"del Servicios Generales"` typo, no counter, stale dept counts) | Blocked · Sessions 06 & 07, both OS |
| MOB-016 | B09, B12 | Android, iOS · Technician | `/(technician)/reports/:id` | `ReportDetailsScreen`, `ReportDetails`, `ReportTransitionSheet`, `AddWorkLogSheet`, `EvidencePreviewModal`, `TabSwitcher` | Technician detail or read-only `queuePreview`, Start/Resolve sheets, WorkLog sheet, History + WorkLogs tabs | In scope · Technician execution | Inspected (`c58f362`); UX-018 (P1 "Agregar Comentario" shown on any status/unassigned), UX-020, UX-021 (reassigned 403 → "Reporte no encontrado"), UX-028 (`AddWorkLogSheet` never resets state, rejects 1–4 chars, `"manager"` copy), UX-029 (reopen reason buried) | Blocked · Sessions 06 & 09, both OS |
| MOB-017 | B09, B11, B13 | Android, iOS · Manager | `/(manager)/reports/:id` | `ReportDetailsScreen`, `ReportDetails`, `AssignTechnicianSheet`, `ReportTransitionSheet`, `EvidencePreviewModal`, `TabSwitcher` | Manager detail, Assign/Reassign sheet, Approve/Reject/Start/Resolve/Close/Reopen/Cancel sheets, History + WorkLogs, links to user/dept | In scope · Manager triage, assignment & verification | Inspected (`c58f362`); UX-018 (no priority edit, no Reject on `APPROVED` service), UX-020, UX-021, UX-025 (P1 lists inactive technicians without `isActive: true`, never resets sheet state), UX-026 (error not cleared on typing, no counter/stats invalidation) | Blocked · Sessions 06 & 08, both OS |
| MOB-018 | B14 | Android, iOS · Technician | `/(technician)/notifications` | `src/app/(technician)/notifications.tsx`, `NotificationCard`, `Pagination`, `PullToRefresh` | Paginated notification list, empty state with CTA, tap to `/reports/:id` | In scope · Implemented mobile notifications | Inspected (`c58f362`); UX-032 (ignores `isError` → `"Todo bajo control."`, no mark-as-read/delete/clear-all, no Socket.IO, no push) | Blocked · Session 11, both OS |
| MOB-019 | B14 | Android, iOS · Member, Head, Manager | `/(member\|head\|manager)/notifications` | `src/app/{(member),(head),(manager)}/notifications.tsx` | Reachable from `TopAppBar` bell; renders only title `"Notificaciones"` | In scope · Exposed stub screens (gap) | Inspected (`c58f362`); UX-032 (P1 blank stubs exposed to 3 of 4 roles from bell icon) | Blocked · Session 11, both OS |
| MOB-020 | B15 | Android, iOS · Head, Manager | `/(head\|manager)/(tabs)/users` | `src/app/{(head),(manager)}/(tabs)/users.tsx`, `StatCard`, `FilterChipRow`, `UserCard`, `Pagination`, `PullToRefresh` | User directory with KPIs, search, inline filter chips (dept/status for Head; status/role/specialty for Manager) | In scope · Mobile user directory (overlaps web B15) | Inspected (`c58f362`); UX-030 (`isError` ignored, Head refresh omits `myDepartments`, B15 mobile scope open); no create-user flow | Blocked · Session 10, both OS |
| MOB-021 | B15 | Android, iOS · Head, Manager | `/(head\|manager)/users/:id` | `UserDetailsScreen`, `UserDetails`, `PasswordInput`, `Select` | User detail + inline edit (`name`, `email`, `isActive`, optional password reset) | In scope · Mobile user edit (overlaps web B15) | Inspected (`c58f362`); UX-030 (4 unthemed black icons in dark mode, no confirm on deactivate, no role/specialty/dept edit) | Blocked · Session 10, both OS |
| MOB-022 | B16, B10 | Android, iOS · Head, Manager | `/(head)/(tabs)/my-department`, `/(manager)/(tabs)/departments`, `/(head\|manager)/departments/:id` | `DepartmentDetailsScreen`, `DepartmentDetails`, `DepartmentCard`, `StatCard`, `FilterChipRow`, `Select` | Head single-dept inline detail / multi-dept list; Manager dept directory + detail; inline settings edit | In scope · Mobile department view/edit (overlaps web B16) | Inspected (`c58f362`); UX-022/UX-030 (ignores `isError`, unthemed black icons, no `requiresApproval` help, B16 mobile scope open); no create-dept or head-assignment | Blocked · Sessions 07 & 10, both OS |
| MOB-023 | B19 | Android, iOS · All roles | Global query/mutation error alerts, skeletons, empty states, offline | `src/app/_layout.tsx`, `AlertProvider`, `alert-component/index.{android,ios,tsx}`, `Skeleton`, `EmptyState`, `PullToRefresh` | Global native alert on API error, skeleton loading, empty states, pull-to-refresh | In scope · Mobile global state & recovery | Inspected (`c58f362`); UX-035 (no offline/NetInfo banner, no `+not-found.tsx` or ErrorBoundary, single-slot `AlertContext` overwrites concurrent errors with no retry, Android `AlertComponent` ignores `destructive`) | Blocked · Session 12, both OS |
| MOB-024 | B20 | Android, iOS · All roles | Cross-surface mobile design & accessibility | `constants/theme.ts`, `hooks/use-theme.ts`, `DotBackground`, `KeyboardAvoidingView`, `ActionText`, `Button`, `Input`, `StyledText` | OS light/dark theme, safe areas, keyboard overlap, font scaling, `ActionText` underline wrapping, touch targets, Spanish copy | In scope · Cross-cutting mobile design & a11y | Inspected (`c58f362`); UX-036 (P1 white-on-orange/red/blue `Button` contrast, dark-mode `Button.Spinner` `#09090b` on `#101013`, deprecated Alan Sans still loaded/used, unthemed icons), UX-037 (`Button`/`Box` lack `accessibilityRole="button"`, 0 `useReducedMotion`) | Blocked · Session 12, both OS |

## Functional block coverage (`B01`–`B20`)

| Block | Name | Web surfaces | Mobile surfaces | Status & boundary notes |
| --- | --- | --- | --- | --- |
| B01 | Authentication | `WEB-001` | `MOB-001` | Covered on both; password reset missing on both |
| B02 | Onboarding | `WEB-002`, `WEB-003`, `WEB-004` | `MOB-002` | Covered on both; email verification link opens `WEB-004` with `reportesmobile://auth` return |
| B03 | Navigation | `WEB-005`, `WEB-013`, `WEB-034` | `MOB-003` | Covered on both; middleware/guards and notification routing reconciled |
| B04 | Home | `WEB-006`, `WEB-007`, `WEB-008`, `WEB-009` | `MOB-004`, `MOB-005`, `MOB-006`, `MOB-007` | Covered on both; manager home is placeholder on web (`UX-003`) and stub on mobile (`UX-004`) |
| B05 | Profile and preferences | `WEB-010` | `MOB-008` | Reviewed in Session 11 (`UX-033`); mobile lacks manual theme override and push settings |
| B06 | Faults creation | `WEB-011`, `WEB-013` | `MOB-009` | Covered on both |
| B07 | Services creation | `WEB-012`, `WEB-013` | `MOB-010` | Covered on both |
| B08 | Lists | `WEB-006`–`WEB-008`, `WEB-014`–`WEB-018` | `MOB-004`–`MOB-006`, `MOB-011`–`MOB-013` | Covered on both |
| B09 | Detail | `WEB-019`–`WEB-022` | `MOB-014`–`MOB-017` | Covered on both |
| B10 | Department decisions | `WEB-007`, `WEB-020`, `WEB-028` | `MOB-005`, `MOB-015`, `MOB-022` | Reviewed in Session 07 (`UX-018` 403 confirmed, `UX-022`–`UX-024`); native blocked both OS |
| B11 | Assignment | `WEB-015`, `WEB-017`, `WEB-022` | `MOB-012`, `MOB-013`, `MOB-017` | Reviewed in Session 08 (`UX-025`–`UX-027`, `UX-018`/`UX-023` confirmed); mobile lacks priority control and filters inactive techs |
| B12 | Execution | `WEB-008`, `WEB-014`, `WEB-021` | `MOB-006`, `MOB-011`, `MOB-016` | Reviewed in Session 09 (`UX-011` confirmed, `UX-028`–`UX-029`); native blocked both OS |
| B13 | Verification | `WEB-022` | `MOB-017` | Reviewed in Session 08 (`UX-026`–`UX-027`); native blocked both OS |
| B14 | Notifications | `WEB-023` | `MOB-018`, `MOB-019` | Reviewed in Session 11 (`UX-032` P1 mobile stubs, `UX-034` web 500→empty & right-click-only actions) |
| B15 | Users and technicians | `WEB-024`–`WEB-027` | `MOB-020`, `MOB-021` | Reviewed in Session 10 (`UX-030`); mobile scope boundary remains open |
| B16 | Departments | `WEB-028`–`WEB-031` | `MOB-022` | Reviewed in Sessions 07 & 10 (`UX-022`, `UX-030`, `UX-031`); mobile scope boundary remains open |
| B17 | Access codes | `WEB-032`, `WEB-033` | Excluded (web-only per product scope) | Reviewed in Session 10 (`UX-030`, `UX-031`); web-only per [reporting rules](../product/REPORTING.md) |
| B18 | Statistics and exports | `WEB-015`–`WEB-018` (`ReportExportModal` + inline charts) | Excluded (web-only per product scope) | Reviewed in Session 10 (`UX-031`); `/manager/stats/*` confirmed as 5 unlinked stubs |
| B19 | Global states | `WEB-035` | `MOB-023` | Reviewed in Session 12 (`UX-035`); broken `error.vue` member links, no offline indicators, `Toast` lacks live region, mobile lacks `+not-found`/ErrorBoundary/retry |
| B20 | Design and accessibility | `WEB-036`, `WEB-034` | `MOB-024` | Reviewed in Session 12 (`UX-036`, `UX-037`); severe WCAG 1.4.3 contrast failures, missing `<html lang>`/`<main>`/skip links/`:focus-visible`/reduced motion/dialog ARIA, mobile `Button`/`Box` a11y & deprecated Alan Sans |

## Non-route interactions and shared controls

### Web non-route interactions & shared components (43 components, excl. `avatar/parts/`)

- **Modals, dialogs & popovers (10):** `Modal.vue` (16 consumers), `ContextMenu.vue` (`NotificationsView`, `NotificationCard`), `AvatarEditorModal.vue` (`UserProfile`), `BannerSelectorModal.vue` (`DepartmentDetail`), `DepartmentHeadSelectModal.vue` (`DepartmentDetail`, `manager/departments/new`), `DepartmentImportModal.vue` (`manager/departments/new`), `DepartmentSelectModal.vue` (`UserDetail`, `manager/access-codes/new`, `manager/users/new`), `ReportExportModal.vue` (`manager/reports/{faults,services}/{index,history}`), `TableColumnFilter.vue` (13 consumers), `TableColumnDateFilter.vue` (11 consumers). Inline page modals also exist in `head/reports/[id]`, `manager/reports/[id]`, `ReportDetail.vue` (Transition, Assign Technician, WorkLog, Image Lightbox), `FaultForm.vue` (Image Lightbox), `NotificationsView.vue` (Clear-all), `DepartmentDetail.vue` & `{head,manager}/users/index.vue` (Deactivate user).
- **Forms & feature views (8):** `FaultForm.vue` (4), `ServiceForm.vue` (4), `TypeSelector.vue` (2), `ReportDetail.vue` (4), `DepartmentDetail.vue` (3), `UserDetail.vue` (2), `UserProfile.vue` (4), `NotificationsView.vue` (5 incl. duplicate `shared/notifications.vue`).
- **Cards & list primitives (5):** `ReportCard.vue` (9), `DepartmentCard.vue` (2), `UserCard.vue` (3), `NotificationCard.vue` (1), `StatCard.vue` (10).
- **States & skeletons (9):** `Skeleton.vue` (7), `EmptyState.vue` (14), `ErrorState.vue` (14), `Toast.vue` (`app.vue` global + `manager/access-codes/index.vue` undo), `NotificationCardSkeleton.vue`, `NotificationsEmptyState.vue`, `ReportChartsSkeleton.vue` (2), `ReportDetailSkeleton.vue`, `UserProfileSkeleton.vue`.
- **Chrome & primitives (9):** `AppNavbar.vue` (4 role layouts), `DotBackground.vue` (6 layouts + `error.vue`), `Footer.vue` (5 layouts + `error.vue`), `Logo.vue` (`layouts/default.vue`, `components.vue`), `Pagination.vue` (17), `Chip.vue` (18), `PushNotificationToggle.vue` (`UserProfile`), `UserAvatar.vue` (13), `HumationAvatar.vue` (2).
- **Dev-only / orphan (2):** `CodeBlock.vue` (`pages/components.vue` only), `reports/DetailCard.vue` (0 consumers — orphan). Composable `usePwa.ts` also has 0 consumers.

### Mobile non-route interactions & shared components (47 component files, 0 orphans)

- **Bottom sheets, modals & native alerts (10 modules / 13 files):** `bottom-sheets.tsx` (7 consumers), `assign-technician-sheet.tsx` (`report-details`), `add-work-log-sheet.tsx` (`report-details`), `report-transition-sheet.tsx` (`report-details`, handles 7 transitions), `evidence-preview.tsx` (`new-report-form`, `report-details`), `filter-drawer-bar.tsx` (5 queue screens), `avatar-editor.tsx` (`my-profile`), `top-app-bar.tsx` (overflow `Modal` + nav chrome, 14 consumers), `alert-component/{index,index.ios,index.android,types}` (`alert-context.tsx` → global `QueryCache`/`MutationCache`), `forms/select.tsx` (bottom-sheet picker, 5 consumers). `new-report-form.tsx` also opens a camera/gallery picker `BottomSheet`.
- **Shared screen & card components (11):** `report-details.screen.tsx` + `report-details.tsx` (4 role routes), `new-report-form.tsx` (8 role routes), `department-details.screen.tsx` + `department-details.tsx` (3 consumers), `user-details.screen.tsx` + `user-details.tsx` (2 consumers), `screens/my-profile.tsx` (4 role routes), `report-card.tsx` (6), `department-card.tsx` (2), `user-card.tsx` (2), `notification-card.tsx` (1: technician only).
- **Common, form & shell primitives (23):** `action-text.tsx` (2), `avatar.tsx` (11), `box.tsx` (10), `button.tsx` (18), `empty-state.tsx` (15), `filter-chip.tsx` (10), `icon-button.tsx` (3), `pagination.tsx` (11), `pull-to-refresh.tsx` (12), `section-title.tsx` (2), `skeleton.tsx` (10), `stat-card.tsx` (8), `styled-text.tsx` (45), `tab-switcher.tsx` (5), `tag.tsx` (9), `forms/checkbox.tsx` (3), `forms/input.tsx` (19), `forms/password-input.tsx` (4), `ui/dot-background.tsx` (16), `ui/keyboard-avoiding-view.tsx` (15), `ui/tabs/custom-tab-bar.tsx` (4), `ui/tabs/dynamic-tab-button.tsx` (1).

## Route aliases, redirects, exclusions and unresolved candidates

### Redirects & routing aliases (not counted in denominator)

- **Web `/` (`pages/index.vue`)**: Always redirected by `middleware/auth.global.ts` to `/auth/login` or `/${expectedRolePrefix}`.
- **Web `/reports/*` and `/notifications` (unprefixed) & cross-role `/reports/*`, `/notifications`**: Dynamically rewritten by `middleware/auth.global.ts` to `/${expectedRolePrefix}${subPath}`.
- **Mobile `/` (`src/app/index.tsx`)**: Immediate `<Redirect>` to `/auth` or `/(member|head|technician|manager)/(tabs)`.
- **Mobile `reportesmobile://` scheme (`app.json`)**: Default Expo Router path matching only (no custom `Linking` listener); `WEB-004` links to `reportesmobile://auth` on narrow viewports.

### Documented exclusions (out of audit denominator)

| Candidate | Client | Classification | Exclusion rationale |
| --- | --- | --- | --- |
| `pages/components.vue` + `CodeBlock.vue` | Web | Dev UI kit showcase | Unlinked developer playground; not a user workflow |
| `pages/docs/[...slug].vue` | Web | Internal Nuxt Content docs | Unlinked (`Footer.vue` link is `#`); not an operational workflow |
| `pages/shared/notifications.vue` | Web | Unreachable duplicate | Unlinked; every role uses `/{role}/notifications` (`WEB-023`) |
| `pages/head/reports/index.vue` | Web | Unreachable stub | Renders `<h1>Cola de Aprobación</h1>` only; superseded by `/head` (`WEB-007`) |
| `pages/technician/reports/new.vue` | Web | Unreachable stub | Renders `"Página en desarrollo"`; unlinked |
| `pages/technician/tasks/index.vue`, `tasks/[id].vue` | Web | Unreachable stubs (2) | Render `<h1>` only; superseded by `/technician` & `/technician/reports/:id` |
| `pages/manager/departments/import.vue` | Web | Unreachable stub | Renders `<h1>` only; superseded by `DepartmentImportModal` on `WEB-031` |
| `pages/manager/technicians/index.vue` | Web | Unreachable stub | Renders `<h1>` only; superseded by `/manager/users?role=TECHNICIAN` (`WEB-025`) |
| `pages/manager/stats/{index,by-area,by-technician,export,resolution-time}.vue` | Web | Unreachable stubs (5) | Render `<h1>` only; export & basic charts live on `WEB-015`–`WEB-018` |
| `components/reports/DetailCard.vue`, `composables/usePwa.ts` | Web | Orphan code | Zero consumers in the application |
| B17 Access codes, B18 Statistics & exports | Mobile | Out-of-scope product boundary | Web-owned administrative scope per [reporting rules](../product/REPORTING.md) |

### Missing capabilities & unresolved gaps logged during inventory

1. **Password recovery (`B01`, Web + Mobile):** Neither client has a "Forgot password" or password-reset request flow.
2. **Mobile notifications (`B14`, Mobile):** 3 of 4 roles (`MOB-019`: Member, Head, Manager) are exposed stubs; Technician (`MOB-018`) lacks mark-as-read, clear-all, unread badge, Socket.IO, and native push notifications.
3. **Manager home (`B04`, Web + Mobile):** `WEB-009` shows four hardcoded `"0"` KPIs and unwired controls (`UX-003`); `MOB-007` shows only `"Hola"` (`UX-004`).
4. **Priority & role-action parity (`B10`/`B11`, Mobile):** `MOB-017` lacks a Manager priority selector; `MOB-015` (`report-details.tsx#L223`) exposes Reject on `APPROVED` faults to `DEPARTMENT_HEAD` (verify against API A10/A12 rule in Session 07).
5. **Broken routes & unresolved components (`B03`/`B08`/`B19`, Web):** `pages/member/index.vue` (`L503`, `L790`) links to `/member/new-service` instead of `/member/reports/new-service`; `error.vue` (`L81`, `L87`) links to `/member/new-fault` and `/member/new-service`; `pages/technician/history.vue` (`L796`) references unresolved `<BasePagination>`; `Footer.vue` has 6 dead `href="#"` links.
6. **Error, retry & offline gaps (`B14`/`B19`, Web + Mobile):** Neither client has an offline indicator; Web `NotificationsView` never renders its `error` ref and `UserProfile`/`UserDetail` swallow save errors to `console.error`; Web `FaultForm`/`ServiceForm`/manager faults use native `alert()`; Mobile has no per-screen inline error/retry state or `+not-found.tsx`.
7. **Specialty queue discoverability (`B12`, Web + Mobile):** Both clients mix `APPROVED` unassigned specialty-queue previews into the technician's main task list without a dedicated tab or visual badge on `ReportCard`.
8. **Product boundary question (`B15`/`B16`, Mobile):** Mobile exposes User and Department edit screens (`MOB-020`–`MOB-022`) even though [reporting rules](../product/REPORTING.md) assign department configuration and staff administration to web. Confirm whether to retain, restrict or refine during Session 10 / `PROD-016`.
9. **Dedicated analytics routes (`B18`, Web):** Confirm whether the 5 stub routes under `/manager/stats/*` are deferred post-pilot or should be removed before release.

## Journey summary

| Role and journey | Web | Mobile |
| --- | --- | --- |
| All · Sign in, correct input, retry | Partial runtime (`WEB-001`), UX-001/002 | Inspected (`MOB-001`), UX-002, timing pending |
| All · Role navigation, deep links and exit | Partial runtime · see [Session 03](#session-03-evidence) | MOB-003 inspected, runtime blocked |
| All · Register, verify, return | Partial runtime (`WEB-002`–`WEB-004`) | Inspected (`MOB-002`), runtime blocked |
| Manager · Identify next work | Partial runtime (`WEB-009`), UX-003 confirmed · see [Session 04](#session-04-evidence) | Inspected (`MOB-007`), UX-004 provisional, runtime blocked |
| Member · Submit both types, track status and reasons | Partial runtime (`WEB-006`, `WEB-011`–`WEB-013`, `WEB-019`), UX-012–021, UX-038–039 · see [Session 05](#session-05-evidence), [Session 06](#session-06-evidence) & [Session 13](#session-13-evidence) | Inspected (`MOB-004`, `MOB-009`–`MOB-010`, `MOB-014`), runtime blocked both OS |
| Department head · Switch department, approve or reject a fault | Partial runtime (`WEB-007`, `WEB-020`, `WEB-028`), UX-018/020–024, UX-038–039 · see [Session 07](#session-07-evidence) & [Session 13](#session-13-evidence) | Inspected (`MOB-005`, `MOB-015`, `MOB-022`), runtime blocked both OS |
| Manager · Triage and assign both types | Partial runtime (`WEB-015`, `WEB-017`, `WEB-022`), UX-018–021, UX-023, UX-025–027, UX-038–039 · see [Session 08](#session-08-evidence) & [Session 13](#session-13-evidence) | Inspected (`MOB-012`, `MOB-013`, `MOB-017`), UX-025 (P1 inactive techs), runtime blocked both OS |
| Technician · Start, document and resolve assigned work | Partial runtime (`WEB-008`, `WEB-014`, `WEB-021`), UX-011/017/018/020/021/028/029, UX-038–039 · see [Session 09](#session-09-evidence) & [Session 13](#session-13-evidence) | Inspected (`MOB-006`, `MOB-011`, `MOB-016`), runtime blocked both OS |
| Manager · Verify, reopen or close | Partial runtime (`WEB-022`), UX-026/027, UX-038–039 · see [Session 08](#session-08-evidence) & [Session 13](#session-13-evidence) | Inspected (`MOB-017`), runtime blocked both OS |

## Initial findings

| ID and proposed priority | Evidence and impact | Proposed acceptance and owner |
| --- | --- | --- |
| UX-001 · P2 · All roles, web | User reports immediate invalid feedback during first entry. [Web sign-in](../../apps/web/app/pages/auth/login.vue#L101) renders email errors directly. Confirmed on first character in both web runs. | Remain neutral during first entry, flag invalid input on blur or submit and clear the error on correction. UX-020 |
| UX-002 · P2 provisional · All roles | User dislikes sign-in error presentation. Inspect [web feedback](../../apps/web/app/pages/auth/login.vue#L191) and [mobile feedback](../../apps/mobile/src/app/auth.tsx#L199) for clarity and recovery. Web focus and stale feedback confirmed. Native presentation unverified. | Distinguish field errors, denied credentials and connection failure in Spanish. Verify readable text, announced errors and a clear next step. DS-019 then UX-020 |
| UX-003 · P1 · Manager, web | [Four fixed zero values](../../apps/web/app/pages/manager/index.vue#L24) hide outstanding work. Confirmed at runtime in [Session 04](#session-04-evidence): 0 API calls across nonempty/empty/failed workloads, unwired/unlabeled `Sedes`/`Periodo` controls, no home next action. | Compare authorized totals with matching queues. Distinguish genuine zero from unavailable data. PROD-016 then WEB-017 |
| UX-004 · P1 provisional · Manager, mobile | [Home renders only a greeting](../../apps/mobile/src/app/%28manager%29/%28tabs%29/index.tsx#L17) with 0 API calls. No work is surfaced there; alternate access exists via `Fallas`/`Servicios` bottom tabs (`MOB-012`/`MOB-013`). Native runtime blocked on Android and iOS. | Identify pending work and open the approved operational queue on device. PROD-016 then MOB-018 |

## Session 02 · Sign-in and onboarding handoff

Prioritized authentication and onboarding entry points to evaluate in Session 02 (`B01`, `B02`):

1. **`WEB-001` (`/auth/login`) and `MOB-001` (`/auth`)** — Highest priority. Validate UX-001 timing and UX-002 error presentation independently per client.
2. **`WEB-004` (`/auth/verify-email`) and `MOB-002` (`/register?resend=1`)** — Email verification states (`verifying`, `success` + `reportesmobile://auth` on `<sm`, `error`, `missing`), resend flow, and return to sign-in.
3. **`WEB-002` (`/auth/register`) and `MOB-002` (`/register` member branch)** — 3-step member registration, optional department skip / private enrollment code, validation, and post-submit verification guidance.
4. **`WEB-003` (`/auth/register-with-code`) and `MOB-002` (`/register` staff branch)** — Staff invitation validation, role confirmation, technician specialty requirement, and re-validation on code edit.
5. **Unauthenticated redirect entry points (`/` and protected routes → `/auth/login` or `/auth`)** and absence of password-recovery entry points.

### Session 02 sign-in test script

Start with an empty session. Type `j`, then `juan@`, pause, blur, correct to a valid synthetic address and submit. Repeat with an invalid submission and a remembered address. Record when each message appears and clears, first invalid focus and layout movement. Compare denied credentials with an unavailable local API and successful retry. Capture light and dark themes without credentials. Record mobile independently.

## Inspection log

Session 01 source discovery ran at revision `c58f36252eff9ac08f4c4dcfdbbd6acffc03a0e0` on branch `docs/cucsur-ux-015-audit-scope` (Windows PowerShell; `rg` unavailable on PATH, so PowerShell `Get-ChildItem` and `Select-String` were used):

```powershell
git status --short --branch
git rev-parse HEAD
Get-ChildItem -Path apps/web/app/pages,apps/web/app/layouts,apps/web/app/middleware,apps/web/app/components,apps/web/app/composables,apps/web/app/stores,apps/web/app/service-worker -Recurse -File
Get-ChildItem -Path apps/mobile/src/app,apps/mobile/src/components,apps/mobile/src/context,apps/mobile/src/hooks,apps/mobile/src/services -Recurse -File
Select-String -Path apps/web/app/pages/member/index.vue -Pattern "new-service"
Select-String -Path apps/web/app/pages/technician/history.vue -Pattern "BasePagination"
Select-String -Path apps/web/app/error.vue -Pattern "new-fault|new-service"
Select-String -Path apps/web/app/pages/manager/reports/services/history.vue -Pattern "fallas"
Select-String -Path apps/mobile/src/components/reports/report-details.tsx -Pattern "canReject"
```

Initial scope searches (pre-Session 01):

```powershell
rg -n 'value="0"|errors.email|errorMessage|Hola' apps/web/app/pages/manager/index.vue apps/web/app/pages/auth/login.vue 'apps/mobile/src/app/(manager)/(tabs)/index.tsx'
rg -n 'mode:|Error|error|onBlur' apps/mobile/src/app/auth.tsx
```

No runtime, device, assistive technology or participant checks ran in Session 01. Pilot recommendation remains pending review.

## Session 02 evidence

Windows, same branch and revision as Session 01. Reviewer walkthrough with synthetic input and Playwright 1.66.1, Chromium 161.0.8219.4. Light desktop 1366×768 and dark responsive web 390×844. These paired samples do not isolate theme from viewport. No participant sessions, live accounts, mail delivery or production API calls.

### WEB-001 · B01 · All roles

1. Open a clean context at / (desktop) or /manager (narrow). Both reached /auth/login without a return target. With the form mounted, enter j, pause 450 ms, replace with juan@, then Tab. **UX-001 confirmed, P2** in both runs. The initially neutral field showed “Ingrese un correo electrónico válido.” at j and through blur. The password field moved down 12 CSS pixels in each layout. The schema checks format before empty input. The email binding in pages/auth/login.vue uses defineField without a touched gate.
2. Click Acceder with that partial address and empty password. Both messages appeared and focus stayed on the submit button. Correct to a synthetic institutional address. Only the password error remained. **UX-002 confirmed in part, P2**. Text and outlines identify the fields visually. The login template lacks explicit field/error associations and a live region for the form error (WCAG 1.3.1, 3.3.1, 4.1.3 review targets). Actual announcements remain untested.
3. Enable remember, enter a synthetic password and submit. A simulated 401 displayed the fixture “Credenciales incorrectas” above Acceder. Editing the address left that rejection visible. Aborting the next valid request instead displayed “Error de comunicación con el servidor.” Neither provided a recovery action. Retrying with a member success fixture reached /member. Clearing cookies and reopening login restored just the address. Fixture wording is illustrative. The API uses “El correo electrónico o la contraseña son incorrectos.” in apps/api/src/modules/auth/auth.service.ts.
4. DS-019 then UX-020 should keep first entry neutral, report format on blur or submit, focus the first invalid field, associate and announce messages, clear stale rejection on edit and preserve retry input. Repeat steps 1–3 after remediation including empty and remembered submissions. These recoverable issues occurred in both samples. No population frequency inferred. No password reset entry found on either client. Web sign-in lacks the direct resend link available on mobile.

### B02 · Web walkthrough in both samples

| Surface | Observed result | Remaining checks |
| --- | --- | --- |
| WEB-002 · member | Empty identity blocked progress. Valid identity reached optional affiliation. Selecting private access without a code explained how to proceed. Unchecking it restored Omitir. Skipping and submitting matching passwords reached email instructions. | Populated department list, load retry, accepted and refused private codes |
| WEB-003 · staff | HTTP 400 kept step 1. Technician success exposed specialties without an explicit role title. Select one, go back, edit the code and validate. A refusal blocked progress. Success required a fresh specialty selection before registration reached email instructions and login/resend actions. | Head role and department confirmation, expired code, duplicate submission |
| WEB-004 · verification | Missing token offered resend. A 400 displayed the fixture error and retry succeeded with a conditional confirmation. Rejected token showed “Enlace no válido”. Accepted token showed “¡Correo verificado!”. Iniciar sesión returned to login. Only narrow web displayed the token-free reportesmobile://auth link. | Slow verifying state (source only), real delivery, used links and native launch |

A separate synthetic 401 on resend and verification redirected to login via apps/web/app/plugins/api.ts. This is a stress case, not evidence of the API returning 401 for expired links. Repeat both themes at both sizes, slow and repeated requests, keyboard order, zoom, contrast and assistive technology before counting complete rows.

### Native inspection · Android and iOS blocked separately

- MOB-001. In apps/mobile/src/app/auth.tsx React Hook Form has no explicit mode. Submit-first validation is expected but UX-001 remains unconfirmed. The schema trims and lowercases email. SecureStore updates before login. Field feedback uses Input.Error and PasswordInput. Rejection uses the API message or “Error al iniciar sesión.” in a centered Input.Error. UX-002 remains provisional on native. Repeat steps 1–3 independently on each OS with both themes, keyboard, focus, screen reader and offline retry.
- MOB-002. In register.tsx member affiliation permits omission or requires a private code. Staff validation precedes identity, shows role/department and requires technician specialties. Editing the code resets invitation and specialties. Registration and /register?resend=1 reach sent guidance. Return calls dismissTo('/auth'). Check these paths and actual email return on each device. In _layout.tsx Stack.Protected gates role groups and index.tsx redirects anonymous users to /auth. Test cold and warm links in Session 03.

### Execution notes

~~~powershell
git status -sb
git rev-parse HEAD
git symbolic-ref refs/remotes/origin/HEAD
pnpm --filter reportes-web dev --port 4321
$env:NUXT_PUBLIC_API_BASE="http://127.0.0.1:4399/api"
pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
C:/Users/jli4n/AppData/Local/Android/Sdk/platform-tools/adb.exe devices
git diff --check
~~~

Port 4321 timed out. Port 4322 worked. Temporary Node scripts piped to node used chromium.launch, page.route for /api/ fixtures (200, 400, 401 or abort), localStorage color-mode, locator.fill, Tab, click and full-page screenshots. External requests were blocked, so icon availability is inconclusive. Discarded a cold run before hydration, a timed-out data-v-app probe and a non-specific back selector. Repeated after mount with the secondary back button. Local captures in %TEMP% use ux015-{light,dark}{fields,verified}.png. Both dev servers stopped. ADB was outside PATH and listed no attached targets. An Android virtual device profile exists but was offline. No iOS target available on this Windows host.

## Session 03 evidence

B03 at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright 1.66.1 and Chromium 161.0.8219.4. Four synthetic role contexts. No participant, production or real authorization checks. WEB-005, WEB-013 and WEB-034 have partial navigation evidence. WEB-006 and WEB-035 also count as partial because the empty-list and 404 actions were tested directly. Landing on another page alone does not count as reviewing it.

### Role journeys

Open / with a session. Inspect desktop links (1366×768 light) and drawer (390×844 dark), choose the second link and use browser Back. Both menus matched in each role. Desktop marked the chosen link active. Narrow selection closed the drawer. Back restored the corresponding role home in all eight trials.

| Role | Web labels in order | Second destination | Native tabs from source |
| --- | --- | --- | --- |
| Member | Inicio, Nueva falla, Nueva solicitud | /member/reports/new-fault | Inicio, Falla, Servicio |
| Head | Panel de aprobación, Usuarios, Mi área, Nueva falla, Nueva solicitud | /head/users | Inicio, Usuarios, Mi Área, Falla, Servicio |
| Manager | Inicio, Fallas, Servicios, Áreas, Usuarios, Claves | /manager/reports/faults | Inicio, Fallas, Servicios, Áreas, Usuarios |
| Technician | Mis Tareas, Historial, Nueva falla, Nueva solicitud | /technician/history | Mis tareas, Historial, Falla, Servicio |

- **Shared exits.** For each desktop role the bell opened notifications, Configuración → Mi perfil opened its profile and Back restored notifications. Both links are document navigations in [AppNavbar.vue](../../apps/web/app/components/layout/AppNavbar.vue). Créditos opened /credits with a simpler shell. Its logo restored the correct role home. The manager theme selector switched to dark.
- **Logout.** In all four narrow contexts Cerrar Sesión changed to ¿Seguro? Closing and reopening settings reset confirmation. Two clicks cleared the fixture cookies and reached /auth/login. Back stayed at login without the role navbar. Escape dismissed neither the confirmation popover nor the drawer.
- **Alternate entry.** Direct /member/reports/new and /head/reports/new offered both role-prefixed creation links. Choosing service reached the correct form route and Back restored the chooser. Neither navbar linked to this chooser. The fault card destination was inspected only.
- **Signed-in links.** For all four roles /notifications?src=test#item and /reports/23?src=bell#item gained the correct role prefix with query and fragment intact. The service worker target /member/reports/23?src=bell#item resolved the same way. An unrelated role path (/manager/users or /head/users for the manager) returned to the caller's home. These are URL observations only. Push delivery, record access and report content remain untested.

### Findings and acceptance checks

All four findings remain open at this revision. Proposed owners describe follow-up work for UX-015 triage. No fixes or post-fix retests ran.

**UX-005 · P2 · Member · WEB-006, WEB-035 · Error recovery**

1. On /member choose Servicios with an empty synthetic list and no filters. Select Solicitar un servicio. Expect the same form as Nueva solicitud.
2. At 1366×844 and 390×844 the action opened /member/new-service and showed 404. On narrow retest the heading was above the viewport (scrollY 614, heading top −215.5 px). The recovery links Solicitar un servicio and Reportar una falla both led to 404. Back from the initial failure restored /member?type=SERVICE_REQUEST. Nueva solicitud in the navbar reached the form at both widths.
3. The primary empty-state path fails repeatedly. A working menu alternative makes the task recoverable. Web routing follow-up should align [both empty states](../../apps/web/app/pages/member/index.vue#L503) and [error shortcuts](../../apps/web/app/error.vue#L81) with /member/reports/new-service and /member/reports/new-fault. Retest both layouts, initial error visibility and filtered zero results where the action must still clear filters.

**UX-006 · P2 · All roles · WEB-005, WEB-001 · Lost context**

1. Without cookies open /reports/23?src=bell#item. Sign in with a valid synthetic response. All four runs went through /auth/login#item to role home. The report and query were lost. The signed-in control above retained both.
2. Users must find the report again. [Middleware](../../apps/web/app/middleware/auth.global.ts) redirects anonymous requests and [login](../../apps/web/app/pages/auth/login.vue#L64) always chooses the role landing page. Web authentication follow-up with UX-020 should resume an allowed internal destination once after role and access checks. Retest denied, expired, external and absent destinations with safe fallback. Preserve ordinary home login.

**UX-007 · P2 · WEB-005 · Keyboard focus and drawer dismissal**

1. At 390×844 open the manager drawer. Tab moved from Cerrar menú through Notificaciones and Configuración to the six links. After Claves, focus moved to Sedes then Periodo behind the fixed 844 px overlay. The toggle exposed no aria-expanded. Escape left the drawer open in all four roles.
2. Open the drawer on manager Fallas and press browser Back. The URL returned to /manager with the overlay still open. Closing manually recovers the page. Focus loss was tested on manager only. Retest other roles sharing AppNavbar.vue.
3. Web navigation owner should expose expanded state, keep focus visible, dismiss on Escape and route change, and restore focus to the opener on cancellation. Verify forward and reverse Tab, browser Back and link selection in each role. Review against WCAG 2.2 criteria 2.4.3, 2.4.11 and 4.1.2. Screen reader behavior remains unverified.

**UX-008 · P2 · WEB-005 · Help and navigation**

Inspect the footer from notifications. In all four roles Documentación, Código Fuente, Aplicación Web, Android, iOS and Guía del Usuario pointed to #. None provides the advertised destination. Créditos worked. Web content owner should supply approved targets or omit unavailable links. Check keyboard activation, destination titles and continued access to credits in Session 12.

### MOB-003 · Independent inspection

- [Root stack](../../apps/mobile/src/app/_layout.tsx) waits for session restoration. [The store](../../apps/mobile/src/stores/use-auth-store.ts) checks stored token expiry, clears unusable credentials and clears authentication on logout. Protected groups and index.tsx select auth or the role tabs. Multi-area heads can see Mis Áreas. CustomTabBar emits tabPress before switching and DynamicTabButton supplies tab role and selection state.
- [TopAppBar](../../apps/mobile/src/components/ui/top-app-bar.tsx) hides Back on listed tabs, calls router.back() on detail without a local history fallback, and offers creation on /faults and /services. The bell pushes /notifications and hides there. Overflow pushes /my-profile or logs out immediately. Notification cards push /reports/{id}. Cold-entry Back and lost context remain hypotheses.
- **Android blocked.** ADB listed no connected target. **iOS blocked.** No attached iOS test target or local simulator on Windows. On each OS repeat with the app stopped and running, in light and dark, with valid, expired and absent sessions. Open reportesmobile://auth, reportesmobile://notifications and reportesmobile://reports/23. Check correct role, Back without prior history, tab reselection, scroll position, logout and re-entry as a different role.

### Execution and limits

~~~powershell
git status -sb
git rev-parse HEAD main origin/main
$env:NUXT_PUBLIC_API_BASE="http://127.0.0.1:4399/api"
pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
C:/Users/jli4n/AppData/Local/Android/Sdk/platform-tools/adb.exe devices -l
git diff --check
~~~

Temporary scripts piped to node used Chromium with --no-proxy-server, synthetic auth cookies or a mocked login, page.route for browser API calls and empty report data. External requests were blocked. Server-side requests had no live API. Do not infer icon availability, workload or multi-area behavior. Early fixed-delay clicks missed hydration. Repeated after waiting for the Vue mount on #__nuxt. A direct query reload did not expose the empty action in time. Selecting Servicios interactively reproduced UX-005. Local PNGs in %TEMP% include ux015-member404.png, ux015-managerfocus.png and ux015-{role}drawer.png. The temporary Nuxt server was stopped.

Remaining web checks include both themes at both widths, multi-area selection, individual menu destinations beyond the sampled paths, history across expired sessions, assistive technology and real notification delivery. Session 04 should compare independently known workloads with empty and failed queues for all roles.

## Session 04 evidence

B04 home at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright 1.66.1 and Chromium 161.0.8219.4 against an in-process synthetic mock HTTP API on `127.0.0.1:4399` so both Nuxt SSR and browser fetches received identical deterministic workloads (nonempty, empty and HTTP 500 failed) across `1366×768` light and `390×844` dark. No participant sessions, live accounts or real authorization checks. `WEB-006`–`WEB-009` have partial runtime evidence; `MOB-004`–`MOB-007` are source-inspected and runtime-blocked on Android and iOS separately.

### Web workload comparison (`WEB-006`–`WEB-009`)

| Surface & role | Nonempty workload | Empty workload | Failed workload (HTTP 500) | Next action trace |
| --- | --- | --- | --- | --- |
| `WEB-006` · Member (`/member`) | Faults tab matched fixture (`2, 1, 1, 0`) and rendered 2 faults. Switching to `Servicios` rendered 3 services (`total: 3`) but never called `/reports/services/stats`; KPIs stayed `2, 1, 1, 0` (**UX-010**). | KPIs `0, 0, 0, 0`. Faults `EmptyState` offered `Reportar una falla` → `/member/reports/new-fault`. Services CTA remains broken (`UX-005`). | KPIs silently rendered `0, 0, 0, 0` (**UX-009**). List showed `ErrorState` with `Reintentar`, which retried `/reports/list` only (never `/reports/faults/stats`). | Row click opened `/member/reports/rep-m-s1`. |
| `WEB-007` · Head (`/head`) | Multi-dept pills rendered `Todas (2)`, `Ingeniería 2`, `Laboratorios 1`. Clicking `Ingeniería` updated KPIs (`4, 1, 3, 0` → `2, 0, 2, 0`) and filtered list. Switching to `Servicios` called `/reports/services/stats?departmentId=dept-1` and updated KPIs to `1, 1, 0, 0`. | KPIs `0, 0, 0, 0`. Empty approval inbox rendered without a creation CTA (creation stays in navbar). | KPIs silently rendered `0, 0, 0, 0` and multi-dept pills vanished silently when `/departments/my` failed (**UX-009**). `Reintentar` retried `/reports/list` only. | Row click opened `/head/reports/rep-h-s1`. |
| `WEB-008` · Technician (`/technician`) | Faults tab rendered `ASSIGNED` and unassigned `APPROVED` preview inline under `"Aquí están tus tareas asignadas."` with KPIs `2, 2, 0, 0` (**UX-011**). Switching to `Servicios` rendered 2 services (`IN_PROGRESS`, `RESOLVED`) but never called `/reports/services/stats`; KPIs stayed `2, 2, 0, 0` (**UX-010**). | KPIs `0, 0, 0, 0`. Empty state rendered `"No tienes fallas asignadas"` / `"No tienes solicitudes de servicio asignadas"`. | KPIs silently rendered `0, 0, 0, 0` (**UX-009**). `Reintentar` retried `/reports/list` only. | Row click opened `/technician/reports/rep-t-s1`. |
| `WEB-009` · Manager (`/manager`) | **UX-003 confirmed, P1.** Zero HTTP API calls (only Socket.IO). All 4 KPIs showed `0`. Changing `Sedes` and `Periodo` fired 0 requests and changed 0 values. Both `<select>` elements lacked `<label>` and `aria-label`. | Identical `0, 0, 0, 0` static output. | Identical `0, 0, 0, 0` static output with no error state or retry control. | No home shortcut; manager must discover `Fallas` or `Servicios` in the navbar/drawer. |

### Findings and acceptance checks

**UX-003 (confirmed) · P1 · Manager · WEB-009 · Static zero dashboard hides active work**

1. Open `/manager` in desktop light and narrow dark while the API holds nonempty, empty or failing workloads.
2. Expected: Authorized totals match operational queues, failures never read as zero, filter controls update data and expose accessible names, and the manager can jump directly to priority work.
3. Observed: `pages/manager/index.vue` makes 0 HTTP requests, hardcodes `value="0"` on all four `StatCard`s, leaves `Sedes`/`Periodo` `<select>` controls unwired and unlabeled (`ariaLabel: null`, `hasLabel: false`), and offers no body CTA.
4. Owner: `CUCSUR-PROD-016` (metric definitions, priorities and boundaries) then `CUCSUR-WEB-017`. Retest nonempty, genuinely empty and HTTP 500 states plus filter changes and keyboard/label accessibility.

**UX-009 · P1 · Member, Head, Technician · WEB-006, WEB-007, WEB-008, MOB-004, MOB-005, MOB-006 · Failed loading mimics zero work and retry omits stats**

1. Return HTTP 500 from `/reports/faults/stats`, `/reports/list` and `/departments/my` on each non-manager home surface, then trigger `Reintentar` on web.
2. Expected (Nielsen #1, #9): Unavailable data is clearly distinguished from genuine zero work, and retrying recovers all failed home queries.
3. Observed (Web runtime): `StatCard.vue` defaults `value: 0` and none of `member/index.vue`, `head/index.vue` or `technician/index.vue` destructure `error` or `refresh` for stats. All 4 KPIs displayed `0` during HTTP 500. Clicking `Reintentar` retried `/reports/list` only, leaving KPIs at `0` and (on Head) leaving the multi-dept switcher missing because `useHeadedDepartments.ts` swallows `/departments/my` errors.
4. Observed (Mobile source inspection, native runtime blocked): `QueryCache.onError` in `apps/mobile/src/app/_layout.tsx` shows a transient native alert, after which `MOB-004`–`MOB-006` ignore `isError`, render `0` in all four `StatCard`s, and render `<EmptyState title="Sin reportes" ... />` with no inline error or retry button.
5. Owner: Shared home error-state follow-up (`CUCSUR-WEB-017` / `CUCSUR-MOB-018` / UX-015 triage). Acceptance: Failed stats show an unavailable indicator (never `0`), failed lists show an inline error state on both clients, and retry refreshes stats, list and headed departments together.

**UX-010 · P2 · Member, Technician · WEB-006, WEB-008, MOB-004, MOB-006 · KPI cards remain fault-only on Services tab**

1. Load Member or Technician home with different nonempty fault and service counts, then switch to the `Servicios` tab.
2. Expected (Nielsen #1, #4): KPI cards reflect the active `Servicios` workload (matching Department Head behavior) or explicitly scope their labels to faults.
3. Observed (Web runtime): Switching to `Servicios` fetched `/reports/list?page=1&type=SERVICE_REQUEST` and rendered service items, but never called `/reports/services/stats` (verified in `apiCallsAfterServicesTab`). KPI cards remained locked to fault counts (`2, 1, 1, 0` on Member; `2, 2, 0, 0` on Technician). Backend `reports.service.ts#L208-L216` already exposes type-scoped `/reports/services/stats`.
4. Observed (Mobile source inspection, native runtime blocked): `(member)/(tabs)/index.tsx` and `(technician)/(tabs)/index.tsx` call `useFaultsStats()` only, whereas `(head)/(tabs)/index.tsx` switches between `useFaultsStats` and `useServicesStats`.
5. Owner: Home KPI parity follow-up (UX-015 triage). Acceptance: Switching between `Fallas` and `Servicios` updates KPIs for Member and Technician on both clients, verified with distinct nonempty counts and a 0-fault / nonempty-service case.

**UX-011 · P2 · Technician · WEB-008, MOB-006 · Unassigned specialty previews mixed into assigned tasks**

1. Load Technician home with one `ASSIGNED` fault and one unassigned `APPROVED` specialty-queue preview.
2. Expected (Nielsen #1, #6): Clearly separate directly assigned actionable tasks from read-only unassigned specialty previews, and avoid irrelevant filters on `Servicios`.
3. Observed (Web runtime + API/Mobile source): Subtitle states `"Aquí están tus tareas asignadas."`, default query requests `ASSIGNED,IN_PROGRESS,RESOLVED,APPROVED`, and backend `getReportStats` (`reports.service.ts#L289-L297`) counts unassigned `APPROVED` previews inside `assigned`. Both items rendered inline with no badge or section separation. On mobile (`MOB-006`), the filter drawer also displays `Impacto` chips on the `Servicios` tab even though service requests have no impact level.
4. Owner: Technician queue clarity follow-up (UX-015 triage). Acceptance: Visually distinguish assigned tasks from read-only specialty previews (or separate tab/section), align KPI copy with counts, and hide `Impacto` filter on mobile `Servicios`.

### Mobile home inspection (`MOB-004`–`MOB-007`) and OS gaps

- **`MOB-004` (`(member)/(tabs)/index.tsx`):** Mirrors web layout with 2×2 `StatCard`s, `TabSwitcher`, search, `FilterDrawerBar` and `PullToRefresh`. Gaps: `useFaultsStats()` only (`UX-010`), no inline error/retry state (`UX-009`), `EmptyState` has no creation CTA (user must use bottom tabs `Falla`/`Servicio`), and subtitle has a missing accent (`"Aquí esta tu resumen."`).
- **`MOB-005` (`(head)/(tabs)/index.tsx`):** Supports multi-department `FilterChipRow` with pending counts and switches between `useFaultsStats` and `useServicesStats`. Gaps: no inline error/retry state (`UX-009`), `/departments/my` error silent, and subtitle typo (`"Aquí esta tu resumen."`).
- **`MOB-006` (`(technician)/(tabs)/index.tsx`):** Mirrors web mixed `ASSIGNED,IN_PROGRESS,RESOLVED,APPROVED` query (`UX-011`), calls `useFaultsStats()` only (`UX-010`), lacks inline error/retry (`UX-009`), and exposes `Impacto` chips on `Servicios`.
- **`MOB-007` (`(manager)/(tabs)/index.tsx` · UX-004 P1 provisional):** Renders only `<StyledText variant="h1">Hola</StyledText>` with 0 API calls and no home shortcut. Manager can reach work via bottom tabs `Fallas` (`MOB-012`) and `Servicios` (`MOB-013`), but landing home surfaces neither workload nor failures.
- **Android blocked:** `adb.exe devices -l` returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** Run nonempty, empty and failed (500/offline) workloads on Android and iOS in light and dark themes, verify transient alert dismissal vs empty-state confusion (`UX-009`), pull-to-refresh recovery, multi-dept chips on Head, tab switching on Member/Technician (`UX-010`), and Manager tab discovery (`UX-004`).

### Execution and limits

~~~powershell
git status -sb
git rev-parse HEAD main origin/main
C:/Users/jli4n/AppData/Local/Android/Sdk/platform-tools/adb.exe devices -l
$env:NUXT_PUBLIC_API_BASE="http://127.0.0.1:4399/api"
pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session04_web.mjs
git diff --check
~~~

The Playwright script started an in-process Node HTTP mock server on `127.0.0.1:4399` (with `Connection: close`) so both SSR and client fetches received identical synthetic responses, while blocking external icon/font requests. An earlier browser-only `page.route` run was discarded because SSR received `ECONNREFUSED` before hydration. Local captures saved in `%TEMP%` include `ux015-s04-{member,head,technician,manager}-nonempty-desktop.png` and `ux015-s04-{member,manager}-failed-desktop.png`. Both the Nuxt dev server and mock API were stopped after execution.

Remaining web checks include both themes at both widths independently, slow-loading skeletons, filtered zero results, assistive technology announcements and live API authorization. Session 05 should review `B06` faults and `B07` services creation (`WEB-011`–`WEB-013`, `MOB-009`–`MOB-010`).

## Session 05 evidence

B06 faults and B07 services creation at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright 1.58.2 / Chromium against an in-process synthetic mock HTTP API on `127.0.0.1:4399` mirroring `CreateReportDto` (`@IsString() @IsNotEmpty() description`) across desktop light (`1366×768`) and narrow dark (`390×844`). No participant sessions, live accounts or real authorization checks. `WEB-011`–`WEB-013` have partial runtime evidence; `MOB-009`–`MOB-010` are source-inspected and runtime-blocked on Android and iOS separately.

### Web creation walkthrough (`WEB-011`–`WEB-013`)

| Surface & roles | Validation & fields | Evidence, errors & interrupted entry | Submission & redirect |
| --- | --- | --- | --- |
| `WEB-013` · Member, Head (`/member/reports/new`, `/head/reports/new`) | Both chooser cards rendered with role-prefixed links (`/reports/new-fault`, `/reports/new-service`). Unlinked from navbars. | Browser Back returned to chooser cleanly in both desktop light and narrow dark. | Fault card opened `new-fault`; Service card opened `new-service`. |
| `WEB-011` · All 4 roles (`FaultForm.vue`) | Submit disabled until `meta.valid` (`initialSubmitDisabled: true`, `initialErrors: []`). Selecting `Otro` mounted custom input without focusing (`isFocused: false`) and without `<label>`/`id`/`aria-label` (**UX-015**). Multi-dept Head saw `#fault-department` defaulting to `dept-1` and submitted `dept-2`; `/departments/my` 500 silently hid the selector (`deptVisibleOn500: false`, `anyErrorText: []`). | 3 files triggered `alert("Máximo 2 fotos permitidas")` (`after3Count: 0`). 2 files hid add button; removing 1 restored it. Lightbox lacked `role="dialog"`/`aria-modal`, thumbnails were non-focusable `<img>`, and `Escape` left preview open (**UX-016**). HTTP 500 triggered `alert(...)`, preserved inputs, and retry re-ran `POST /upload` (`uploadCount` 1 → 2, **UX-014**). Leaving mid-entry showed no confirmation (`interruptedEntryDialogsDelta: 0`). | All 4 roles redirected to `/{prefix}/reports/rep-created-123` with `evidenceIds` attached and no success toast. |
| `WEB-012` · All 4 roles (`ServiceForm.vue`) | `Descripción*` displayed a required asterisk, yet `CreateServiceSchema` left `description` optional and rendered no error slot. Selecting `Insumos` → `Otros materiales` mounted no custom input (`customServiceInputCount: 0`, **UX-015**). Multi-dept Head selected `dept-2` and sent `departmentId: "dept-2"`. | Submitting without `description` passed client validation, hit HTTP 400 (`description should not be empty`), triggered generic `alert(...)` and rendered zero inline errors (**UX-012**, **UX-014**). Leaving mid-entry discarded input silently. | Member → `/member`, Head → `/head`, Technician → `/technician`, Manager → `/manager` (static zero dashboard `UX-003`), with no success toast and no detail redirect (**UX-013**). |

### Findings and acceptance checks

**UX-012 · P1 · All roles · WEB-012, MOB-010 · Service description optional in clients but required by API**

1. Open new service creation on web (`WEB-012`) or mobile (`MOB-010`), select category, subject, sede and location, leave description blank, and submit.
2. Expected (Nielsen #5, #9): Client schemas, labels and inline errors match `CreateReportDto` (`apps/api/src/modules/reports/dto/create-report.dto.ts#L102-L104`, `@IsString() @IsNotEmpty() description`), either blocking blank submission inline or relaxing the API for `SERVICE_REQUEST`.
3. Observed (Web runtime): `ServiceForm.vue` shows `Descripción*`, but `apps/web/app/schemas/reports.zod.ts#L23` marks `description` optional and the template has no `errors.description` or `.textarea--error`. Submitting without `description` sent the request without `description`, failed HTTP 400, popped a generic `alert()` and showed zero field errors (`descErrorsAfter400: []`).
4. Observed (Mobile source inspection, native runtime blocked): `apps/mobile/src/components/reports/new-report-form.tsx#L571` explicitly labels the field `"Detalles (Opcional)"`, `apps/mobile/src/schemas/reports.zod.ts#L18-L45` only requires `description` for `FAULT`, and submission sends `description: ""`, failing HTTP 400 into the generic `"No se pudo crear el reporte."` alert.
5. Impact & owner: Core service submission fails on valid-looking optional input on both clients. Owner: Shared form contract follow-up (UX-015 triage / `DS-019`). Acceptance: Decide required vs optional service description, align API DTO, both Zod schemas, labels and inline errors, and verify blank and whitespace-only submissions on both clients.

**UX-013 · P2 · All roles · WEB-012 · Service submission redirects to role root without confirmation**

1. Submit a valid service request as Member, Head, Technician or Manager on `WEB-012`.
2. Expected (Nielsen #1, #4): Confirm submission and open `/{prefix}/reports/:id` (matching `WEB-011`, `MOB-009` and `MOB-010`) so the creator sees the folio, status and next owner.
3. Observed (Web runtime): `ServiceForm.vue#L70-L77` redirected all four roles to role root (`/member`, `/head`, `/technician`, `/manager`) with no toast. For Member/Head/Technician this opens the default `Fallas` tab rather than `Servicios`; for Manager it opens the static zero dashboard (`UX-003`), hiding the new request.
4. Owner: Web creation flow follow-up (UX-015 triage). Acceptance: Redirect `ServiceForm.vue` to `/{prefix}/reports/${report.id}` and provide accessible creation confirmation on both clients.

**UX-014 · P2 · All roles · WEB-011, WEB-012 · Native `alert()` blocks error recovery and re-uploads evidence on retry**

1. Upload 3 images or trigger HTTP 500 on `/reports/create` in `WEB-011`, or trigger HTTP 400/500 in `WEB-012`, dismiss the dialog, and retry.
2. Expected (Nielsen #4, #9; `DS-019`): Display inline or toast feedback in the Neo-Brutalist system with ARIA live announcements, explain the failure, and reuse already-uploaded `evidenceIds` across retries.
3. Observed (Web runtime): `FaultForm.vue` (4 sites: submit, >2 files, >2 MB post-optimization cap vs API 3 MiB in `REPORTING.md`, decode error) and `ServiceForm.vue` (1 site) call `window.alert()`. Inputs stayed intact after dismissal, but retrying after a `/reports/create` 500 re-ran `POST /upload` (`uploadCount` 1 → 2).
4. Owner: `DS-019` form feedback pattern then web creation follow-up. Acceptance: Replace all `alert()` calls with accessible inline/toast messages, align client/API size messaging, and avoid duplicate uploads on retry.

**UX-015 · P2 · All roles · WEB-011, WEB-012, MOB-009, MOB-010 · Disabled submit hides errors, custom subject gaps and silent unsaved loss**

1. Open blank creation forms; select `Otro` (`WEB-011`) or `Otros materiales` (`WEB-012`); enter partial text and navigate away; open Head creation while `/departments/my` returns HTTP 500.
2. Expected (Nielsen #3, #5, #9): Users can discover missing fields clearly, custom subject inputs have accessible labels and cross-client parity, interrupted entry warns before discarding work, and failed department fetches surface an error.
3. Observed (Web runtime): Submit buttons stay `:disabled="!meta.valid"`, hiding why submission is blocked. In `WEB-011`, `Otro` mounted a custom input with `autofocus` that did not focus (`isFocused: false`) and had no `<label>`, `id` or `aria-label`. In `WEB-012`, `Otros materiales` opened no custom text input (`customServiceInputCount: 0`), unlike `MOB-010`. Navigating away discarded partial input silently (`interruptedEntryDialogsDelta: 0`). Under `/departments/my` 500, `#fault-department` vanished without error (`deptVisibleOn500: false`, extends `UX-009`).
4. Observed (Mobile source inspection, native runtime blocked): `new-report-form.tsx` uses `mode: 'onChange'`, renders a red `"Campos faltantes"` card immediately on initial mount (listing `Edificio / Aula` even on Services and omitting `departmentId`), disables submit until valid, resets `departmentId` after submit, and has no unsaved-changes guard on Manager stack routes (`/(manager)/reports/new-*`).
5. Owner: `DS-019` form pattern + creation follow-up. Acceptance: Explain missing fields without premature error noise, add accessible labels and `Otros materiales` parity on web, warn before discarding dirty forms, and surface `/departments/my` failures.

**UX-016 · P2 · All roles · WEB-011, MOB-009 · Evidence preview accessibility gaps and mobile permission/contrast defects**

1. Attach 2 images on `WEB-011`, open preview, press `Escape` and inspect DOM semantics; inspect `MOB-009` evidence picker and preview (`new-report-form.tsx`, `use-evidence-images.ts`, `evidence-preview.tsx`).
2. Expected (WCAG 2.1.1, 1.4.3, 4.1.2; Nielsen #1, #9): Evidence thumbnails and lightbox work via keyboard with dialog semantics and `Escape` close; mobile explains denied camera/gallery permissions and maintains icon contrast in both themes.
3. Observed (Web runtime): Thumbnails are `<img @click>` (`imgTabIndex: null`, not keyboard-activatable); `.preview-overlay` lacked `role="dialog"` and `aria-modal`, and `Escape` left it open (`lightboxOpenAfterEsc: true`). `FaultForm.vue` also has no `onBeforeUnmount` cleanup for remaining `blob:` URLs.
4. Observed (Mobile source inspection, native runtime blocked): `use-evidence-images.ts#L81,L116` silently returns when camera or gallery permission is denied (`!permission.granted`); `new-report-form.tsx#L759` places hardcoded `color="white"` on the `variant="nothing"` (`bg-surface-container`, `#ffffff` in light mode) gallery button icon; `EvidencePreviewModal` close `IconButton` lacks `accessibilityLabel`; and `new-report-form.tsx#L823` has a tense typo (`"Consideró que..."` instead of `"Considero que..."`).
5. Owner: Evidence & accessibility follow-up (UX-015 triage). Acceptance: Keyboard-accessible thumbnail buttons and modal dialog with `Escape`/focus management on web; permission denial guidance, themed gallery icon contrast, accessible close label and copy fix on mobile.

### Mobile creation inspection (`MOB-009`–`MOB-010`) and OS gaps

- **`MOB-009` (`new-report-form.tsx` `FAULT`):** Covers category grid, subjects + `"Otro"` custom input, required `Detalles`, multi-dept `Select` for Head, `SecureStore`-remembered `Sede`, `Edificio / Aula`, max-2 evidence picker (`BottomSheet` camera/gallery + `EvidencePreviewModal`), impact cards, `"Campos faltantes"` summary and `router.push('/reports/${response.id}')`. Gaps: `UX-015` (premature red missing card, no Manager stack unsaved guard, post-submit `departmentId` reset) and `UX-016` (silent permission denial, white-on-white gallery icon in light mode, missing close `accessibilityLabel`, `"Consideró"` typo, compression errors fall back silently to original URI without checking 3 MiB limit).
- **`MOB-010` (`new-report-form.tsx` `SERVICE_REQUEST`):** Reuses the same form without evidence or impact, and supports custom text for `"Otros materiales"`. Gaps: **UX-012 (P1)** (`"Detalles (Opcional)"` sends `""` and fails API 400) and `UX-015` (`FIELD_LABELS.location` shows `Edificio / Aula` instead of `Edificio / Área`).
- **Android blocked:** `adb.exe devices -l` returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** Exercise `MOB-009` and `MOB-010` across all 4 roles in light and dark themes on Android and iOS: verify blank service description 400 (`UX-012`), camera/gallery permission denial and grant, >2 photo cap, `EvidencePreviewModal` blur/aspect/close, software keyboard overlap on `Detalles` and `"Otro"` inputs, `Select` bottom sheet scroll, `SecureStore` `Sede` persistence, multi-dept Head submission, and `router.push('/reports/:id')` back stack behavior.

### Execution and limits

~~~powershell
git status -sb
git log -n 5 --oneline
C:/Users/jli4n/AppData/Local/Android/Sdk/platform-tools/adb.exe devices -l
$env:NUXT_PUBLIC_API_BASE="http://127.0.0.1:4399/api"
pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session05_web.mjs
git diff --check
~~~

An earlier Playwright run failed with a 30 s locator timeout because synthetic cookie names used `auth_token`/`auth_user` instead of `authToken`/`authUser` (`apps/web/app/stores/auth.ts`); fixing the cookie names completed all role and failure scenarios cleanly. Local captures saved in `%TEMP%` include `ux015-s05-fault-filled-desktop.png`, `ux015-s05-head-fault-dark.png` and `ux015-s05-service-empty-desc-desktop.png`. Both the Nuxt dev server and mock HTTP API were stopped after execution.

Remaining web checks include both themes at both widths independently, slow upload/processing states, >2 MB optimization rejection, keyboard-only full-form submission, assistive technology announcements and live API authorization. Session 06 should review `B08` lists and `B09` report detail (`WEB-006`–`WEB-008`, `WEB-014`–`WEB-022`, `MOB-004`–`MOB-006`, `MOB-011`–`MOB-017`).


## Session 06 evidence

B08 lists and B09 report detail at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright (`@playwright/test` Chromium) against an in-process synthetic mock HTTP API on `127.0.0.1:4399` across desktop light (`1366×768`) and narrow dark (`390×844`). No participant sessions, live accounts or real authorization checks. `WEB-006`–`WEB-008` and `WEB-014`–`WEB-022` have partial runtime evidence; `MOB-004`–`MOB-006` and `MOB-011`–`MOB-017` are source-inspected and runtime-blocked on Android and iOS separately.

### Web B08 lists walkthrough (`WEB-006`–`WEB-008`, `WEB-014`–`WEB-018`)

| Surface & role | Search, filters & narrow behavior | Pagination & return position | Empty / filtered-zero / error states |
| --- | --- | --- | --- |
| `WEB-006`–`WEB-008` · Member, Head, Technician | Desktop `TableColumnFilter` and `TableColumnDateFilter` sync to URL query. At `390×844`, `visibleFilterButtonsNarrow: 0` because filters live inside `hidden sm:block` tables (**UX-019**). `ReportCard` nests `<button>` inside `<article role="button" tabindex="0">` (`nestedInteractiveCard: true`). | `Pagination.vue` navigated to `?page=2` cleanly, and clicking detail breadcrumb `Mis Reportes` restored `/member?page=2` via `handleBack()` (`router.back()`). Prev/Next icon buttons lacked `aria-label` (`ariaLabel: null`) and active page lacked `aria-current` (**UX-019**). | Empty/filtered-zero/error covered in Sessions 04 and 06 (`UX-005`, `UX-009`). |
| `WEB-014` · Technician (`/technician/history`) | `Estado` dropdown exposed non-historical statuses (`Pendiente`, `En Progreso`, `hasNonHistoricalStatusesInDropdown: true`) even though default query is `CLOSED,CANCELLED`; active-filter summary omitted search chip; `visibleFilterButtonsNarrow: 0` at `390×844` (**UX-017**, **UX-019**). | **UX-017 (P1):** `<BasePagination>` rendered as unresolved HTML tag (`unresolvedBasePagination: 1`, `paginationButtons: 0`, Vue console resolve warning), blocking page 2+ access. | Filtered-zero (`search=noexiste`) showed `Limpiar filtros` (`clearBtnVisible: true`); HTTP 500 (`search=trigger500`) showed `ErrorState` with `Reintentar` (`errorRetryVisible: true`). |
| `WEB-015`–`WEB-018` · Manager queues & history | Desktop filters worked and synced URLs; narrow viewports hid all column filters (`UX-019`). `WEB-018` subtitle copy-paste read `"Historial completo de fallas cerradas, rechazadas o canceladas."` instead of solicitudes de servicio (**UX-019**). | `WEB-015` navigated to `/manager/reports/faults?page=2`. Navbar `Fallas` link reset to `/manager/reports/faults`; detail breadcrumb uses `handleBack()`. | On `WEB-015` HTTP 500, all 5 KPIs silently rendered `0` (`TOTALES 0 PENDIENTES 0 EN ATENCIÓN 0 ESCALADOS 0 RESUELTOS 0`, extends `UX-009`); `WEB-016`/`WEB-018` empty copy says `"resueltas"` instead of `"cerradas"`. |

### Web B09 report detail walkthrough (`WEB-019`–`WEB-022`)

| Surface & role | Metadata, priority & SLA | Evidence, history & work logs | Role actions & error state |
| --- | --- | --- | --- |
| `WEB-019` · Member (`/member/reports/:id`) | Rendered raw English priority `MEDIUM` (`showsRawPriorityMedium: true`, **UX-020**). Displayed `Plazo SLA` (`showsSlaDeadline: true`). Fired unauthorized `GET /users/technician/list` (HTTP 403, `unauthorizedTechCalls: 1`, **UX-018**). | Evidence thumbnails were non-focusable `<div>`s (`tabIndex: null`); lightbox closed on `Escape` (`lightboxClosedByEsc: true`) with `aria-label="Cerrar"`, but lacked `role="dialog"`/`aria-modal` (**UX-021**). Service detail rendered `"No se adjuntaron imágenes."` (`serviceShowsNoImagesCard: true`, **UX-020**). | Showed `Cancelar` on `PENDING_APPROVAL`. HTTP 500 error screen had `Volver` only and no `Reintentar` button (`errorHasRetryBtn: 0`, **UX-021**). |
| `WEB-020` · Head (`/head/reports/:id`) | Rendered raw English priority `HIGH` (`showsRawPriorityHigh: true`, **UX-020**). Fired unauthorized `/users/technician/list` 403 on both loads (`unauthorizedTechCalls: 2`, **UX-018**). | History timeline rendered SLA system actor (`Escalación automática de SLA`, `showsSlaSystemActor: true`). | Showed `APROBAR` + `RECHAZAR` on `PENDING_APPROVAL`, and **still exposed `RECHAZAR` on `APPROVED` fault** (`approvedActions: ["RECHAZAR"]`, **UX-018 P1**). |
| `WEB-021` · Technician (`/technician/reports/:id`) | Rendered raw English priority `URGENT` (`showsRawPriorityUrgent: true`, **UX-020**). Fired unauthorized `/users/technician/list` 403 (`unauthorizedTechCalls: 2`, **UX-018**). | `Bitácora` tab showed `Agregar Registro` and work log text, but rendered **no badge** for `requiresManagerAttention: true` (`workLogShowsAttentionBadge: false`, **UX-020**). `queuePreview` showed read-only banner with `previewActions: []`. | Showed `RESOLVER` on assigned `IN_PROGRESS` fault. |
| `WEB-022` · Manager (`/manager/reports/:id`) | `#priority` `<select>` showed Spanish labels (`HIGH` selected), but lacked `<label for="priority">` and `aria-label` (`hasLabel: false`, `ariaLabel: null`, **UX-020**), stays enabled on terminal states, and uses `alert()` on error. | `Historial` and `Bitácora` tabs switched cleanly; `requiresManagerAttention` remained hidden (**UX-020**). | `APPROVED` fault showed `CANCELAR`, `RECHAZAR` and `Asignar Técnico`; `APPROVED` service showed `CANCELAR` only (no `RECHAZAR`, **UX-018**); `RESOLVED` fault showed `CERRAR REPORTE` and `REABRIR`. |

### Findings and acceptance checks

**UX-017 · P1 · Technician · WEB-014, MOB-011 · Unresolved `<BasePagination>` breaks Technician history pagination and leaks non-historical statuses**

1. Open `/technician/history` (`WEB-014`) with `total: 12` (`lastPage: 2`), inspect pagination and open the `Estado` column filter; inspect `MOB-011` (`(technician)/(tabs)/history.tsx`).
2. Expected (Nielsen #1, #4, #5): Technicians can paginate through closed/cancelled history, filter only applicable historical statuses, and distinguish filtered-zero search results from empty history.
3. Observed (Web runtime): `apps/web/app/pages/technician/history.vue#L796` renders unresolved `<BasePagination>` (`unresolvedBasePagination: 1`, `paginationButtons: 0`, Vue console warning), making page 2+ unreachable. The `Estado` filter exposes all 8 statuses including `Pendiente` and `En Progreso` (`hasNonHistoricalStatusesInDropdown: true`), and the active-filter summary omits the search query chip.
4. Observed (Mobile source inspection, native runtime blocked): `apps/mobile/src/app/(technician)/(tabs)/history.tsx` renders `<Pagination>`, but passes raw `search` without `useDebounce` (requesting per keystroke), has no `FilterDrawerBar`, ignores `isError` (`UX-009`), and renders `"Sin historial"` / `"No tienes reportes cerrados o cancelados."` even when a search query returns 0 matches.
5. Owner: Technician history follow-up (UX-015 triage). Acceptance: Replace `<BasePagination>` with `<Pagination>`, restrict status filter to `CLOSED`/`CANCELLED` on `WEB-014`, debounce search and add filtered-zero copy on `MOB-011`, and verify page 2 navigation and filtered-zero recovery.

**UX-018 · P1 · Department Head, Technician, Manager · WEB-019–022, MOB-015–017 · Role-action mismatches and unconditional technician-list fetches on report detail**

1. Open `APPROVED` fault as Head (`WEB-020`, `MOB-015`), `APPROVED` service as Manager (`WEB-022`, `MOB-017`), `CLOSED`/unassigned report as Technician (`MOB-016`), and any detail as Member/Head/Technician (`WEB-019`–`WEB-021`).
2. Expected (Nielsen #5, #4; `REPORTING.md` A10/A12): Show only actions permitted for the viewer's role and current report state, and fetch manager-only data only when needed by managers.
3. Observed (Web runtime): `head/reports/[id].vue#L140` exposes `RECHAZAR` on `APPROVED` faults (`approvedActions: ["RECHAZAR"]`), which fails API A10/A12 (`PENDING_APPROVAL` only for Head). `manager/reports/[id].vue#L140` hides `RECHAZAR` on `APPROVED` service requests (`approvedServiceActions: ["CANCELAR"]`). `ReportDetail.vue#L442` calls `GET /users/technician/list` unconditionally on mount for Member, Head and Technician (`unauthorizedTechCalls`: 1, 2, 2 → HTTP 403).
4. Observed (Mobile source inspection, native runtime blocked): `report-details.tsx#L221-L225` likewise exposes `Rechazar` on `APPROVED` faults to `DEPARTMENT_HEAD` and hides it on `APPROVED` services for Manager; `report-details.tsx#L664-L677` shows `"Agregar Comentario"` on `Bitácora` for any Technician regardless of assignment or terminal status; and `MOB-017` omits priority editing altogether.
5. Owner: Report detail role-gating follow-up (UX-015 triage). Acceptance: Align all detail action guards with API rules across both clients, lazy-load `/users/technician/list` only when Manager opens the assign modal, and decide Manager mobile priority editing scope.

**UX-019 · P2 · All roles · WEB-006–008, WEB-014–018, MOB-011–013 · Narrow web hides all column filters, pagination lacks ARIA and list/archive gaps**

1. Open web list pages at `390×844` narrow viewport; inspect `Pagination.vue` and `ReportCard.vue`; load `WEB-015` under stats HTTP 500 and open `WEB-018`; inspect `MOB-012`–`MOB-013`.
2. Expected (WCAG 4.1.2, 1.4.10; Nielsen #4, #7): Filters remain usable on narrow viewports, pagination exposes accessible names and current-page state, cards avoid nested interactive controls, and copy matches the entity type.
3. Observed (Web runtime): All `TableColumnFilter` and `TableColumnDateFilter` controls reside inside `hidden sm:block` tables (`visibleFilterButtonsNarrow: 0` on `WEB-006` and `WEB-014`). `Pagination.vue` prev/next buttons lack `aria-label` and active page lacks `aria-current="page"`. `ReportCard.vue` nests `<button>` inside `<article role="button" tabindex="0">` (`nestedInteractiveCard: true`). `WEB-015` stats 500 renders `0` across all 5 KPIs (extends `UX-009`), `WEB-018` subtitle says `"fallas"` instead of `"solicitudes de servicio"`, and `WEB-016`/`WEB-018` empty copy says `"resueltas"` instead of `"cerradas"`.
4. Observed (Mobile source inspection, native runtime blocked): `MOB-012` and `MOB-013` do not separate active queues from archived (`CLOSED`/`CANCELLED`/`REJECTED`) history and ignore `isError` on both list and stats (`UX-009`).
5. Owner: Shared list & responsive filter follow-up (UX-015 triage). Acceptance: Provide a narrow-viewport filter drawer on web lists, add `aria-label`/`aria-current` to `Pagination.vue`, remove nested interactive controls in `ReportCard.vue`, fix `WEB-018`/`WEB-016` copy, and clarify mobile Manager history filtering.

**UX-020 · P2 · All roles · WEB-019–022, MOB-014–017 · Raw English priority, hidden `requiresManagerAttention` flag and fault-only fields on services**

1. Inspect fault and service detail views across Member, Head, Technician and Manager, including a work log with `requiresManagerAttention: true`.
2. Expected (Nielsen #1, #2, #4; WCAG 1.3.1): Localized Spanish labels for all metadata, visible indicator on priority work logs, labeled priority selector for managers, and no fault-only fields on service requests.
3. Observed (Web runtime): `ReportDetail.vue#L867` renders raw English `MEDIUM`/`HIGH`/`URGENT` to non-managers (`showsRawPriorityMedium/High/Urgent: true`). Manager `#priority` `<select>` lacks `<label for="priority">` and `aria-label` (`hasLabel: false`, `ariaLabel: null`), remains enabled on closed/cancelled/rejected reports, and uses `alert()` on error. `Bitácora` renders no badge for `requiresManagerAttention: true` (`workLogShowsAttentionBadge: false`). Service detail renders `"No se adjuntaron imágenes."` (`serviceShowsNoImagesCard: true`).
4. Observed (Mobile source inspection, native runtime blocked): `report-details.tsx#L859-L905` also omits `requiresManagerAttention`; `report-details.tsx#L276` shows `"No se adjuntaron imágenes."` on services; `report-details.tsx#L473-L480` unconditionally renders `Impacto` (`IMPACT_CONFIG[report.impact].label`) on services; and `slaDeadline` is omitted completely.
5. Owner: Report detail presentation follow-up (UX-015 triage). Acceptance: Map priority via `PRIORITY_LABELS` on web, label and status-gate Manager priority control, display a clear attention badge on flagged work logs on both clients, hide evidence/impact sections on `SERVICE_REQUEST`, and surface `slaDeadline` on mobile.

**UX-021 · P2 · All roles · WEB-019–022, MOB-014–017 · Report detail error state lacks retry and evidence thumbnails lack keyboard/dialog semantics**

1. Load `/member/reports/rep-error-500` (`WEB-019`) and inspect `report-details.screen.tsx` (`MOB-014`–`MOB-017`); inspect evidence thumbnails and lightbox on `WEB-019`.
2. Expected (Nielsen #9; WCAG 2.1.1, 4.1.2): Transient load failures offer an explicit retry action distinct from 403/404, and evidence previews are keyboard-activatable dialogs.
3. Observed (Web runtime): HTTP 500 rendered `"¡Chispas! Algo salió mal."` with `Volver` only (`errorHasRetryBtn: 0`, `errorHasBackBtn: 1`), conflating server failure with missing permissions. Evidence thumbnails are non-focusable `<div>`s (`tabIndex: null`). Opening the lightbox closed cleanly on `Escape` (`lightboxClosedByEsc: true`), but `.preview-overlay` lacked `role="dialog"` and `aria-modal="true"` (extends `UX-016`).
4. Observed (Mobile source inspection, native runtime blocked): `report-details.screen.tsx#L53-L59` ignores `isError` and renders `<EmptyState title="Reporte no encontrado" />` on HTTP 500 or 403 with no retry button.
5. Owner: Detail recovery & evidence a11y follow-up (UX-015 triage). Acceptance: Distinguish 403/404 from 500/network errors with an explicit `Reintentar` button on both clients, convert web evidence cards to `<button>` elements, and add dialog ARIA/focus return to the lightbox.

### Mobile B08/B09 inspection (`MOB-004`–`MOB-006`, `MOB-011`–`MOB-017`) and OS gaps

- **`MOB-011` (`(technician)/(tabs)/history.tsx`):** Clean `TabSwitcher` + `Pagination`, but un-debounced `search`, no `FilterDrawerBar`, no filtered-zero copy (`UX-017`), and no inline error/retry (`UX-009`).
- **`MOB-012`–`MOB-013` (`(manager)/(tabs)/{faults,services}.tsx`):** Horizontal `StatCard`s, debounced search, `FilterDrawerBar` and `Pagination`. Gaps: mix active and archived reports with no dedicated History screen (`UX-019`), and ignore `isError` on list and stats (`UX-009`).
- **`MOB-014`–`MOB-017` (`report-details.screen.tsx`, `report-details.tsx`):** Shared detail view with `EvidenceImages`, `EvidencePreviewModal`, `TransitionSheet`, `AssignTechnicianSheet`, `AddWorkLogSheet` and `Historial`/`Bitácora` `TabSwitcher`. Gaps: Head `canReject` on `APPROVED` faults, Technician `"Agregar Comentario"` on any status/unassigned report and missing Manager priority control (`UX-018`); hidden `requiresManagerAttention`, `"No se adjuntaron imágenes."` and `Impacto` row rendered on `SERVICE_REQUEST`, and missing `slaDeadline` (`UX-020`); error state mimics 404 without retry (`UX-021`).
- **Android blocked:** `adb.exe devices -l` returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** On Android and iOS in light and dark themes, verify list search debounce (`MOB-011`), `FilterDrawerBar` bottom sheet scroll/clear, pagination + back return position from detail, `SERVICE_REQUEST` detail rendering with null `impact` (`UX-020`), `EvidencePreviewModal` zoom/close, Head `APPROVED` reject failure (`UX-018`), Technician closed-report work-log failure (`UX-018`), and HTTP 500 pull-to-refresh recovery (`UX-021`).

### Execution and limits

~~~powershell
git status --short --branch
git log -n 5 --oneline
C:/Users/jli4n/AppData/Local/Android/Sdk/platform-tools/adb.exe devices -l
$env:NUXT_PUBLIC_API_BASE='http://127.0.0.1:4399/api'; pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session06_web.mjs
git diff --check
~~~

Two initial Playwright runs were discarded after fixing a hidden mobile `EmptyState` locator match and a strict-mode match on the `Bitácora de Trabajo` `<section>`; the third run exited 0 with all 7 test groups verified. Local captures saved in `%TEMP%` include `ux015-s06-tech-history-desktop.png`, `ux015-s06-manager-services-history.png`, `ux015-s06-member-detail-desktop.png`, `ux015-s06-head-approved-detail.png`, `ux015-s06-tech-worklog-detail.png` and `ux015-s06-manager-resolved-dark.png`. Both the Nuxt dev server and mock HTTP API were stopped after execution.

Remaining web checks include both themes at both widths independently, slow-loading skeletons, scroll-position restoration across long lists, assistive technology announcements and live API authorization. Session 06 handed off to Session 07 (`B10`).


## Session 07 evidence

B10 department decisions at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright (`@playwright/test` Chromium) against an in-process synthetic mock HTTP API on `127.0.0.1:4399` mirroring `ApproveReportDto`, `RejectReportDto`, `ReportsService` A10/A12 and `DepartmentsService.update`, across desktop light (`1366×768`) and narrow dark (`390×844`). No participant sessions, live accounts or real authorization checks. `WEB-007`, `WEB-019`, `WEB-020` and `WEB-028` have partial runtime evidence; `MOB-005`, `MOB-014`, `MOB-015` and `MOB-022` are source-inspected and runtime-blocked on Android and iOS separately.

### Web B10 department decisions walkthrough (`WEB-007`, `WEB-019`, `WEB-020`, `WEB-028`)

| Surface & role | Department switching & settings scope | Approve / Reject modals, validation & recovery | Decision visibility & errors |
| --- | --- | --- | --- |
| `WEB-007` · Head (single & multi-dept) | Single-dept Head hid pill switcher (`singleDeptPillsVisible: false`). Multi-dept Head rendered `Todas (2)` plus `Laboratorio de Cómputo 3` and `Ingeniería en Obras y Servicios 1`; clicking dept B synced `?departmentId=dept-b`, filtered rows (`3 → 1`) and scoped `/reports/services/stats?departmentId=dept-b` on the `Servicios` tab. | Decisions on `WEB-020` only refresh `report-detail-${id}`, leaving `my-headed-departments` pending badge counts stale until reload (**UX-024**). | Stats & `/departments/my` 500 fallback covered in Session 04 (`UX-009`). |
| `WEB-020` · Head (`/head/reports/:id`) | Evidence thumbnails (2) opened on click (still non-focusable `<div>`s, `UX-021`). On `APPROVED` fault, `RECHAZAR` remained visible (`rejectBtnVisibleOnApproved: true`) and submitting a valid reason failed with API HTTP 403 `"No tienes permisos para rechazar un reporte ya aprobado."` (**UX-018** confirmed at runtime). | Approve optional comment triggered immediate error on 1st character `"o"` (`immediateErrorOn1Char: true`). Reject validated empty, `<5` (`"mal"`), and `>250` (`255` chars), had no `maxlength` or counter, and preserved input across HTTP 500 retry. Dismissing Approve after 500 via `Escape` leaked its error banner into Reject (`staleApproveErrorLeakedToReject: true`). `Modal.vue` lacked `role="dialog"`/`aria-modal` and labels lacked `for` (**UX-023**). | Both Approve and Reject updated status and `Historial del Reporte` on HTTP 200, with no toast confirmation (`toastCountAfterApprove: 0`). |
| `WEB-019` · Member (`/member/reports/:id`) | Verified both Approved (desktop light) and Rejected (narrow dark `390×844`) faults after Head action. | Read-only tracking of Head decision. | Status chip (`Aprobado`/`Rechazado`), Head comment/reason and Head actor name rendered accurately, but rejection reason appeared only inside `Historial del Reporte` at `y: 1819` on narrow dark with no top summary callout (**UX-024**). |
| `WEB-028` · Head (`/head/my-department`, `/head/departments/:id`) | Single-dept Head rendered inline `DepartmentDetail` (`Mi Área` / `Laboratorio de Cómputo`); multi-dept Head rendered 2 `DepartmentCard`s with `3 pendientes`. Unowned `/head/departments/dept-unowned` rendered `"Área no accesible"`. `Reportes`/`Miembros` sections stayed hidden for Head, yet `/reports/list` and `/users/list` still fired on mount (**UX-022**). | `DepartmentDetail` hid `Jefe de Área` selector (`hasHeadAssignmentControl: false`), matching API. Switching to `Privado` with empty `Código de Inscripción` sent `PATCH /edit` → HTTP 400 and **swallowed the error silently** (`visibleErrorAfter400: 0`, `stillEditingAfter400: true`, 8 console errors). Helper copy wrongly stated `"fallas y solicitudes"` require approval (**UX-022**). | Clicking Head name in `DepartmentCard` routed to `/manager/users/:id` and bounced to `/head` (`urlAfterHeadNameClick: .../head`, **UX-024**). Filling a valid code saved cleanly (`exitedEditOnSuccess: true`). |

### Findings and acceptance checks

**UX-022 · P1 · Department Head · WEB-028, MOB-022 · Silent department-settings save failures and validation mismatch on web; mobile ignores load errors and dark-mode icon contrast**

1. Open `/head/departments/dept-a` (`WEB-028`), click `Editar`, switch `Visibilidad` to `Privado` leaving `Código de Inscripción` blank, and click `Guardar`; inspect `MOB-022` (`my-department.tsx`, `department-details.screen.tsx`, `department-details.tsx`).
2. Expected (Nielsen #1, #5, #9; WCAG 1.3.1, 1.4.3, 4.1.2; `REPORTING.md`): Client validation requires an enrollment code for private departments before submitting, API save/load errors display actionable Spanish feedback, approval helper copy accurately describes fault-only approval, and hidden Manager-only tables are not fetched for Heads.
3. Observed (Web runtime): `DepartmentDetail.vue#L66-L71` allows blank `enrollmentCode` on private departments, sending `PATCH /departments/:id/edit` which fails API `departments.service.ts#L494` with HTTP `400`. `saveChanges` (`L397`), `saveBanner` (`L422`), `activateUser` (`L432`) and `confirmDeactivate` (`L451`) log errors to `console.error` only — rendering zero visible feedback (`visibleErrorAfter400: 0`, `stillEditingAfter400: true`) and no loading state on `Guardar`. Line 642 falsely states `"las fallas y solicitudes deberán ser aprobadas"` (services always bypass approval). Mount unconditionally fetches `/reports/list` and `/users/list` even though both sections are `v-if="role === Role.MANAGER"`. Edit labels lack `for` (`unassociatedLabels: 2`) and approval toggles lack `aria-pressed`.
4. Observed (Mobile source inspection, native runtime blocked): `schemas/departments.zod.ts` validates private `enrollmentCode` properly, and mutations alert via `AlertProvider`. However, `my-department.tsx` ignores `isError` and shows `"Sin áreas asignadas"` on 500; `department-details.screen.tsx` ignores `isError` and shows `"Área no encontrada"` on 500/403 with no retry; `department-details.tsx` omits `color` on 4 `<Ionicons>` (black in dark mode) and gives no explanation for `¿Requiere aprobación?`.
5. Owner: Department settings & recovery follow-up (UX-015 triage; confirm B16 mobile scope in `PROD-016`). Acceptance: Add conditional private-code validation, visible error/loading states and fault-only approval copy on `DepartmentDetail.vue`, skip manager-only fetches for Head, associate labels/`aria-pressed`, and add error/retry + themed icons on `MOB-022`.

**UX-023 · P2 · Department Head · WEB-020, MOB-015 · Decision modal validation timing, shared error leak on Escape/backdrop close, missing dialog ARIA and mobile error-clear/copy gaps**

1. On `WEB-020`, open `Aprobar`, type `"o"`, trigger HTTP 500, press `Escape`, then open `Rechazar`; inspect `Modal.vue` and `MOB-015` (`report-transition-sheet.tsx`, `use-reports.ts`).
2. Expected (DS-019; WCAG 1.3.1, 4.1.2; Nielsen #1, #5, #9): Optional/required comments validate on blur/submit and clear on edit; each modal isolates and resets its error state on any dismiss path; modals expose dialog ARIA and character limits; success confirms the transition.
3. Observed (Web runtime): Typing 1 character `"o"` in optional Approve immediately rendered `"El comentario debe tener al menos 5 caracteres."` (`immediateErrorOn1Char: true`, extends `UX-001`). Because `head/reports/[id].vue` shares one `errorMessage` ref across both modals and `<Modal v-model>` closes on `Escape`/backdrop without calling `closeApproveModal()`, dismissing Approve after 500 leaked the Approve error banner into Reject (`staleApproveErrorLeakedToReject: true`). `Modal.vue` lacked `role="dialog"`, `aria-modal="true"` and focus management (`hasDialogRole: false`, `hasAriaModal: false`), both `<label>`s lacked `for`, Reject lacked `maxlength` and a `/250` counter, and success showed no toast (`toastCountAfterApprove: 0`).
4. Observed (Mobile source inspection, native runtime blocked): `report-transition-sheet.tsx` validates on submit, but `onChangeText={setComment}` never clears `error` while typing, omits `maxLength` and character counter, and contains a grammar typo (`"cola del Servicios Generales"` instead of `"cola de Servicios Generales"`). `useReportTransition` does not invalidate `departmentKeys.my()` or `stats` on success.
5. Owner: Shared modal & form feedback (`DS-019`) + B10 decision follow-up. Acceptance: Isolate/reset modal state on `close`, adopt blur/submit validation and clear-on-edit, add dialog ARIA, label `for`, counters and success toast on web, fix mobile clear-on-type/copy and invalidate dept/stats queries.

**UX-024 · P2 · Department Head, Member · WEB-007, WEB-019, WEB-028, MOB-005, MOB-014 · Broken manager user link in `DepartmentCard`, stale multi-dept badges, mobile Head home gaps and buried rejection reason**

1. As multi-dept Head on `/head/my-department` (`WEB-028`), click the assigned Head's name inside `DepartmentCard`; inspect `WEB-007`, `WEB-019` (`390×844` rejected fault), `MOB-005` and `MOB-014`.
2. Expected (Nielsen #1, #4, #6): Links inside shared cards respect the viewer's role, multi-dept pending counts stay current after decisions/refresh, and Members immediately see why a fault was rejected.
3. Observed (Web runtime): `DepartmentCard.vue#L56` hardcodes `navigateTo('/manager/users/' + department.head.id)` (and nests `<nuxt-link>` without `to` + `<button>` inside `<article role="button">`, extending `UX-019`); clicking it as Head bounces to `/head` (`urlAfterHeadNameClick: .../head`). `head/reports/[id].vue` does not refresh `my-headed-departments`, leaving pending badges stale on `WEB-007`/`WEB-028`. On `WEB-019`, Head's rejection reason is rendered only inside `Historial del Reporte` (`y: 1819` on `390×844`) with no summary callout near the `Rechazado` status chip.
4. Observed (Mobile source inspection, native runtime blocked): `MOB-005` (`(head)/(tabs)/index.tsx`) passes un-debounced `search` to `useListReports`, `handleRefresh` omits `refetchMyDepartments()` (leaving pending chip counts stale), and tapping `Todas (N)` does not reset `page` to `1`. `MOB-014` likewise buries rejection reasons in the bottom timeline.
5. Owner: Shared card & decision-visibility follow-up (UX-015 triage). Acceptance: Gate or omit Head link in `DepartmentCard` by role, refresh headed-department counts after decisions and pull-to-refresh, debounce `MOB-005` search and reset page on `Todas`, and surface a concise rejection-reason banner on `REJECTED` reports for Members.

### Mobile B10 inspection (`MOB-005`, `MOB-014`, `MOB-015`, `MOB-022`) and OS gaps

- **`MOB-005` (`(head)/(tabs)/index.tsx`):** Single-dept hides `FilterChipRow`; multi-dept shows `Todas (N)` and dept chips with `(pendingReports)` and switches faults/services stats cleanly. Gaps: un-debounced search, pull-to-refresh omits `refetchMyDepartments()`, `Todas` does not reset `page` (`UX-024`), ignores `isError` (`UX-009`), typo `"Aquí esta"`.
- **`MOB-015` (`report-details.tsx`, `report-transition-sheet.tsx`):** `Approve`/`Reject` open `TransitionSheet` with submit-time validation (5–500 optional / 5–250 required) and preserve input on mutation error. Gaps: `canReject` exposes `Rechazar` on `APPROVED` faults (`UX-018`), `onChangeText` never clears validation error, `"del Servicios Generales"` typo, no counter/`maxLength`, and `useReportTransition` omits `departmentKeys.my()`/`stats` invalidation (`UX-023`).
- **`MOB-014` (`report-details.tsx`):** Shows `Aprobado`/`Rechazado` status and Head comment/reason + actor in `Historial` timeline; lacks top-level rejection reason callout (`UX-024`).
- **`MOB-022` (`(head)/(tabs)/my-department.tsx`, `department-details.screen.tsx`, `department-details.tsx`):** Single-dept renders `DepartmentDetails` inline; multi-dept lists `DepartmentCard`s (with pending tag and working `/(head)/departments/:id` navigation); `departmentEditSchema` enforces private `enrollmentCode`. Gaps: `isError` falls through to `"Sin áreas asignadas"` / `"Área no encontrada"` with no retry, 4 unthemed `<Ionicons>` turn black in dark mode, and `¿Requiere aprobación?` has no helper text (`UX-022`).
- **Android blocked:** `adb.exe devices -l` returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** On Android and iOS in light and dark themes, verify multi-dept `FilterChipRow` horizontal scroll and stat scoping (`MOB-005`), `TransitionSheet` keyboard avoidance over multiline `Motivo` input, `APPROVED`-fault Reject 403 alert (`UX-018`), error persistence while typing (`UX-023`), Member visibility of rejected fault reason (`MOB-014`), and `MOB-022` dark-mode icon contrast + private-code validation + HTTP 500 fallback (`UX-022`).

### Execution and limits

~~~powershell
git status; git branch -vv; git log -n 5 --oneline
C:/Users/jli4n/AppData/Local/Android/Sdk/platform-tools/adb.exe devices -l
$env:NUXT_PUBLIC_API_BASE='http://127.0.0.1:4399/api'; pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session07_web.mjs
git diff --check
~~~

Earlier script runs failed on workspace `@playwright/test` path resolution, a strict-mode match on `Servicios` (colliding with synthetic department name `"Ingeniería en Obras y Servicios"`), and `locator('main')` (role layouts do not render a `<main>` landmark); after fixing those selectors, the final run exited 0 with all 6 test groups verified. Local captures saved in `%TEMP%` include `ux015-s07-head-multidept-desktop.png`, `ux015-s07-head-reject-500.png`, `ux015-s07-head-approved-reject-403.png`, `ux015-s07-member-rejected-dark.png` and `ux015-s07-head-my-departments.png`. Both the Nuxt dev server and mock HTTP API were stopped after execution.

Remaining web checks include keyboard-only modal focus trapping, both themes at both widths independently, slow-loading skeletons, banner selection persistence on `WEB-028`, assistive technology announcements and live API authorization. Session 07 handed off to Session 08 (`B11`/`B13`).


## Session 08 evidence

B11 assignment and B13 verification at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright (`@playwright/test` Chromium) against an in-process synthetic mock HTTP API on `127.0.0.1:4399` mirroring `ReportsService` (`assign`, `reassign`, `start`, `resolve`, `close`, `reopen`, `cancel`, `priority`, `approve`) and `UsersService.findTechnicians`, across desktop light (`1366×768`) and narrow dark (`390×844`). No participant sessions, live accounts or real authorization checks. `WEB-015`, `WEB-017` and `WEB-022` have partial runtime evidence; `MOB-012`, `MOB-013` and `MOB-017` are source-inspected and runtime-blocked on Android and iOS separately.

### Web B11/B13 walkthrough (`WEB-015`, `WEB-017`, `WEB-022`)

| Surface & flow | Triage, priority & assignment | Transitions & verification (`CLOSE` / `REOPEN`) | Validation, errors & a11y |
| --- | --- | --- | --- |
| `WEB-015` · Manager faults queue (`/manager/reports/faults`) | Rendered 4 inline priority `<select>`s with **duplicate `id="priority"`** (`duplicateIdCount: 4`) and zero `aria-label` (`anyHasAriaLabel: false`, **UX-027**). Successful priority update did not refresh `/reports/faults/stats` (`statsRefetchedAfterPriority: false`). | Queue navigation to `WEB-022` worked cleanly. | Failed priority update fired blocking native `window.alert("No se pudo actualizar la prioridad.")` (extends `UX-014`). |
| `WEB-017` · Manager services queue (`/manager/reports/services`) | Rendered service queue with `servicesInlinePriorityCount: 0` (priority editable on detail only, **UX-027**). | Service detail (`WEB-022`) exposed `Asignar Técnico` and `Cancelar` (which transitioned to `Cancelado`), while `Rechazar` remained missing on `APPROVED` service (`serviceRejectBtnCount: 0`, **UX-018** confirmed). | Same narrow-filter/stats gaps from Session 06 (`UX-009`, `UX-019`). |
| `WEB-022` · Assign & Reassign (`/manager/reports/:id`) | Assign modal supported page 1 → 2 (`Elena Castro`), `Electricista` filter (`2`), and debounced search `"Roberto"` (`1`). Reassign kept title `"Asignar Técnico"` / CTA `"ASIGNAR"`, kept current technician selectable (`currentTechStillSelectable: true`), and logged raw IDs (`Reasignado de tech-1 a tech-2.`, **UX-025**). | Manager-driven `Iniciar Trabajo` → `En Progreso` and `Resolver` → `Resuelto` succeeded cleanly. | Technician cards were non-focusable `<div>`s (`techCardsFocusable: false`), specialty pills lacked `aria-pressed`, `<label>` lacked `for`, 1-char comment `"x"` triggered immediate error + disabled `Asignar`, and HTTP 400 (`"técnico activo válido"`) displayed inline with clean retry (**UX-026**). |
| `WEB-022` · Verification & Approve/Reject (`/manager/reports/:id`) | On `CLOSED` report in narrow dark (`390×844`), `#priority` `<select>` remained enabled (`prioritySelectStillEnabledOnClosed: true`, **UX-027**). | `Reabrir` required 5–500 chars, preserved input across HTTP 500 retry, and returned status to `En Progreso` with reason in history. `Cerrar Reporte` transitioned to `Cerrado` with optional comment and 0 toasts (`toastCountAfterClose: 0`). | `Reabrir` disabled `Confirmar` when empty (`confirmDisabledWhenEmpty: true`), making required message unreachable; `"mal"` showed `"El comentario..."` instead of `"El motivo..."`; no `for`/counter (`hasCharCounter: false`, **UX-026**). Approve 500 → `Escape` → Reject leaked Approve error banner (`managerApproveErrorLeakedToReject: true`, extends **UX-023**). |

### Findings and acceptance checks

**UX-025 · P1 · Manager · MOB-017, WEB-022 · Mobile `AssignTechnicianSheet` lists inactive technicians without filtering or badge and never resets state; web reassignment lacks context and logs raw user IDs**

1. Inspect `MOB-017` (`assign-technician-sheet.tsx#L55-L60`, `use-reports.ts#L229`) and exercise Assign/Reassign on `WEB-022` (`ReportDetail.vue#L1314`, `reports.service.ts#L1063`).
2. Expected (Nielsen #1, #5, #9; `REPORTING.md` A06/A07): Only active technicians appear for assignment, reassignment clearly distinguishes itself from initial assignment and avoids re-selecting the current assignee, and audit history displays readable technician names.
3. Observed (Mobile source inspection, native runtime blocked): `assign-technician-sheet.tsx#L55-L60` calls `useListUsers({ page, role: Role.TECHNICIAN, search, specialty })` **without `isActive: true`**, listing deactivated technicians with no inactive indicator; tapping one fails API A06/A07 with HTTP 400 (`"El usuario asignado debe ser un técnico activo válido."`) and surfaces only a generic global alert. The sheet also never resets selection, comment, error, search or page on close/reopen, never clears `error` on typing, always reads `"Asignar Técnico"`/`"Asignar"` during reassignment, and `useAssignReport` omits `stats` invalidation.
4. Observed (Web runtime): Web uses `/users/technician/list` (active-only on API) and shows HTTP 400 inline (`error400BannerVisible: true`). However, clicking `Reasignar técnico` opens `"Asignar Técnico"` with CTA `"ASIGNAR"` (`reassignModalTitle: "Asignar Técnico"`), keeps the currently assigned technician selectable without a current-owner badge (`currentTechStillSelectable: true`), and `Historial del Reporte` displays raw IDs (`Reasignado de tech-1 a tech-2.`, `historyShowsRawIdsInReassignTrail: true`).
5. Owner: Assignment & reassignment follow-up (UX-015 triage). Acceptance: Pass `isActive: true` (or use `/users/technician/list`) and reset sheet state on close in `MOB-017`, differentiate `"Reasignar Técnico"` and mark/disable the current assignee on both clients, and resolve technician names in reassignment history entries.

**UX-026 · P2 · Manager · WEB-022, MOB-017 · Assignment and verification modals have keyboard/ARIA barriers, premature 1-char errors, unreachable empty-reopen feedback and no load-error or toast feedback**

1. Exercise `Asignar Técnico`, `Reabrir`, `Cerrar Reporte` and `Aprobar`/`Rechazar` on `WEB-022`; inspect `MOB-017` (`assign-technician-sheet.tsx`, `report-transition-sheet.tsx`).
2. Expected (WCAG 2.1.1, 4.1.2; DS-019; Nielsen #1, #9): Technician selection is keyboard-operable, modals distinguish list load failures from empty search results, validation uses blur/submit timing with actionable copy and counters, and completed transitions confirm success.
3. Observed (Web runtime): Technician cards in `AssignTechnicianModal` are non-focusable `<div>`s (`techCardsFocusable: false`), specialty pills lack `aria-pressed`, `<label>` elements lack `for`, and failed `/users/technician/list` falls through to `"No se encontraron técnicos..."` without retry. Typing 1 char `"x"` in optional assign comment immediately renders `.input-error` and disables `Asignar` (`immediateAssignCommentError: true`, `assignBtnDisabledOnShortComment: true`). In `Reabrir`, `Confirmar` is disabled when empty (`confirmDisabledWhenEmpty: true`), making `"El motivo de la reapertura es obligatorio."` dead code; `"mal"` says `"El comentario..."` instead of `"El motivo..."`; no `maxlength` or `/500` counter (`hasCharCounter: false`). Completed transitions show 0 toasts (`toastCountAfterClose: 0`), and `manager/reports/[id].vue` reproduces the Approve→Reject shared `errorMessage` leak on `Escape` (`managerApproveErrorLeakedToReject: true`, extends `UX-023`).
4. Observed (Mobile source inspection, native runtime blocked): `TransitionSheet` for `REOPENED`/`CLOSED` and `AssignTechnicianSheet` never clear `error` on typing, omit character counters/`maxLength`, and omit `stats` invalidation on mutation success.
5. Owner: Shared modal & form feedback (`DS-019`) + Manager detail follow-up. Acceptance: Make technician rows `<button>`/`aria-pressed`, add list load error/retry, align comment validation with `DS-019`, fix `Reabrir` copy/counter, isolate `manager/reports/[id].vue` modal errors, and add confirmation toasts.

**UX-027 · P2 · Manager · WEB-015, WEB-017, WEB-022 · Inline priority selects duplicate `id="priority"`, lack accessible names, fire `alert()`, leave charts stale and stay enabled on closed reports**

1. Open `/manager/reports/faults` (`WEB-015`), change inline priority under HTTP 500 and HTTP 200; inspect `/manager/reports/services` (`WEB-017`) and a `CLOSED` report on `WEB-022`.
2. Expected (WCAG 4.1.2; Nielsen #1, #5, #9): Every table select has a unique ID and accessible label, priority errors render non-blocking feedback, stats stay synced, and terminal reports lock priority edits.
3. Observed (Web runtime): `WEB-015` renders duplicate `id="priority"` on every row (`duplicateIdCount: 4`) with no `aria-label` (`anyHasAriaLabel: false`); HTTP 500 triggers native `window.alert("No se pudo actualizar la prioridad.")` (extends `UX-014`); HTTP 200 never refreshes `/reports/faults/stats` (`statsRefetchedAfterPriority: false`). `WEB-017` omits inline priority editing (`servicesInlinePriorityCount: 0`), while `WEB-022` keeps `#priority` enabled even after `CLOSED` (`prioritySelectStillEnabledOnClosed: true`, extends `UX-020`).
4. Owner: Manager triage & detail follow-up (UX-015 triage). Acceptance: Give each row select a unique ID and `aria-label="Prioridad de <asunto>"`, replace `alert()` with toast/inline recovery, refresh stats after priority changes, disable priority edits on terminal states (`CLOSED`/`CANCELLED`/`REJECTED`), and decide inline priority parity for `WEB-017`.

### Mobile B11/B13 inspection (`MOB-012`, `MOB-013`, `MOB-017`) and OS gaps

- **`MOB-012`–`MOB-013` (`(manager)/(tabs)/{faults,services}.tsx`):** Horizontal KPI cards, debounced search, `FilterDrawerBar` and `Pagination`. Gaps from Session 06 remain (`UX-009` error fallback, `UX-019` active+archived mixed), and priority is not editable from list or detail (`UX-018`).
- **`MOB-017` (`report-details.tsx`, `assign-technician-sheet.tsx`, `report-transition-sheet.tsx`):** Exposes `Asignar Técnico`/`Reasignar`, `Iniciar`, `Resolver`, `Cerrar`, `Reabrir` (5–500 required) and `Cancelar`. Gaps: **UX-025 (P1)** (`useListUsers` omits `isActive: true`, listing inactive technicians with no badge; sheet never resets state or distinguishes Reassign; `useAssignReport` omits `stats` invalidation), `UX-018` (no priority edit, no Reject on `APPROVED` service), `UX-026`/`UX-023` (error not cleared on typing, no counter/`maxLength`, `useReportTransition` omits `stats` invalidation).
- **Android blocked:** `adb.exe devices -l` returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** On Android and iOS in light and dark themes, verify `AssignTechnicianSheet` scroll + keyboard avoidance + inactive technician 400 alert (`UX-025`), sheet state persistence across reopen, `Reabrir` 5–500 validation + error persistence while typing (`UX-026`), `Cerrar` confirmation, and `APPROVED` service missing `Rechazar` (`UX-018`).

### Execution and limits

~~~powershell
$env:NUXT_PUBLIC_API_BASE='http://127.0.0.1:4399/api'; pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session08_web.mjs
git diff --check
~~~

Two earlier runs failed on Spanish label mismatches (`"Electricidad"` → `"Electricista"`, `"Iniciar"` → `"Iniciar Trabajo"`); after updating those selectors, the third run exited 0 with all 6 test groups verified. Local captures saved in `%TEMP%` include `ux015-s08-assign-modal-400.png`, `ux015-s08-reopen-500.png` and `ux015-s08-closed-narrow-dark.png`. Both the Nuxt dev server and mock HTTP API were stopped after execution.

Remaining web checks include both themes at both widths independently, keyboard-only modal navigation, `/users/technician/list` HTTP 500 inside `AssignTechnicianModal`, assistive technology announcements and live API authorization. Session 08 handed off to Session 09 (`B12`).


## Session 09 evidence

B12 technician execution at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright (`@playwright/test` Chromium) against an in-process synthetic mock HTTP API on `127.0.0.1:4399` mirroring `ReportsService` (`start`, `resolve`, `addWorkLog`, `queuePreview`, reassigned HTTP 403) and `CreateWorkLogDto`, across desktop light (`1366×768`) and narrow dark (`390×844`). No participant sessions, live accounts or real authorization checks. `WEB-008`, `WEB-014` and `WEB-021` have partial runtime evidence; `MOB-006`, `MOB-011` and `MOB-016` are source-inspected and runtime-blocked on Android and iOS separately.

### Web B12 execution walkthrough (`WEB-008`, `WEB-014`, `WEB-021`)

| Surface & flow | Assignment discovery & specialty preview | Start, work logs & resolve | Reopened, reassigned & history states |
| --- | --- | --- | --- |
| `WEB-008` · Technician home (`/technician`) | Listed 3 rows (`ASSIGNED`, reopened `IN_PROGRESS`, unassigned `APPROVED` preview) with **no preview badge** (`homeShowsPreviewBadge: false`, **UX-011** confirmed) and **no reopened badge** (`homeShowsReabiertoBadge: false`, **UX-029**). | Navigation into assigned and preview details worked cleanly. | Stats & narrow filter gaps covered in Sessions 04 & 06 (`UX-009`, `UX-010`, `UX-019`). |
| `WEB-021` · Specialty preview (`/technician/reports/rep-preview`) | Read-only banner `"Vista previa de una falla disponible por especialidad."` rendered cleanly with 0 action buttons (`previewActionBtns: 0`) and no `Bitácora` tab (`previewBitacoraTab: 0`). | All mutation actions properly withheld on read-only preview. | — |
| `WEB-021` · Execution (`ASSIGNED → IN_PROGRESS → RESOLVED`) | Full assigned detail rendered `Iniciar Trabajo` and `Bitácora` (`Agregar Registro`). | `Iniciar Trabajo` → `En Progreso` succeeded. `WorkLogModal` validated `>500` chars, preserved input across HTTP 500 retry, and appended to `Bitácora`, but `<label>` lacked `for`, no `/500` counter, `sr-only` checkbox had **no `focus-within` ring**, and 0 toasts fired (`toastCountAfterLog: 0`, **UX-028**). Narrow dark `Resolver` → `Resuelto` hid `Agregar Registro` (`addLogVisibleAfterResolve: 0`). | Reopened job (`rep-reopened`) showed Manager's reopen reason only in bottom `Historial del Reporte` (`y: 1944` at `390×844`, **UX-029**). Reassigned HTTP 403 showed `"¡Chispas!"` / `"no tienes permisos"` + `Volver` (`UX-021`). |
| `WEB-014` · Technician history (`/technician/history`) | Listed closed job (`historyRows: 1`). | — | `<BasePagination>` and non-historical status filter gaps logged in Session 06 (`UX-017`). |

### Findings and acceptance checks

**UX-028 · P2 · Technician · WEB-021, MOB-016 · Work-log modal accessibility/feedback gaps on web; mobile `AddWorkLogSheet` never resets state, rejects 1–4 char comments and uses English `"manager"` copy**

1. On `WEB-021`, open `Bitácora` → `Agregar Registro`, inspect label/checkbox focus/counter, test `>500` chars and HTTP 500 retry; inspect `MOB-016` (`add-work-log-sheet.tsx`) against `CreateWorkLogDto`.
2. Expected (WCAG 1.3.1, 2.4.7; Nielsen #1, #2, #4; `CreateWorkLogDto`): Work-log inputs match API rules (1–500 chars), reset cleanly after submission, provide visible keyboard focus on checkboxes, use campus Spanish, and confirm submission (especially when flagging manager attention).
3. Observed (Web runtime): `WorkLogModal` (`ReportDetail.vue#L1443-L1515`) lacks `<label for="workLogComment">`, `maxlength` and `/500` counter (`labelForAttr: null`, `hasCharCounter: false`); `requiresManagerAttention` uses `<input type="checkbox" class="sr-only">` inside a styled `<div>` with **no `focus-within` indicator** (`checkboxIsSrOnly: true`, `checkboxBoxHasFocusWithin: false`); `Guardar` is disabled when empty without hint; and saving shows 0 toasts (`toastCountAfterLog: 0`) without confirming that managers were notified.
4. Observed (Mobile source inspection, native runtime blocked): `add-work-log-sheet.tsx` stays mounted inside `ReportDetails` and **never resets** `comment`, `requiresManagerAttention` or `error` after saving/closing, pre-filling the previous entry on reopen; rejects 1–4 char comments (`trimmed.length < 5`) despite `CreateWorkLogDto` allowing 1–500 chars; `onChangeText` never clears `error`; and the checkbox says `"Requiere atención del manager"` instead of Spanish (`"Encargado"`).
5. Owner: Technician execution & form feedback follow-up (`DS-019` / UX-015 triage). Acceptance: Add `for`, `/500` counter, `focus-within` ring and success toast on web; reset `AddWorkLogSheet` state on close/success, align 1–500 validation with API, clear errors on edit and localize `"manager"` to `"Encargado"` on mobile.

**UX-029 · P2 · Technician · WEB-008, WEB-021, MOB-006, MOB-016 · Reopened jobs lack list/detail callout; mobile `MOB-006` search lacks debounce and exposes non-active statuses**

1. Open `/technician` (`WEB-008`) and a reopened `IN_PROGRESS` fault on `WEB-021` (`390×844` dark); inspect `MOB-006` (`(technician)/(tabs)/index.tsx`) and `MOB-016`.
2. Expected (Nielsen #1, #6, #7): Technicians immediately spot reopened jobs and why they were returned, and mobile queue filters match active technician statuses with debounced search.
3. Observed (Web runtime): Reopened jobs look identical to regular `En Progreso` tasks in `WEB-008` (`homeShowsReabiertoBadge: false`) and `WEB-021` renders the Manager's reopen reason only inside the bottom `Historial del Reporte` timeline (`y: 1944`, `inTimeline: true`) with no top callout. Confirmed `UX-011` (`homeShowsPreviewBadge: false`) and `UX-021` (reassigned HTTP 403 conflated with 500 under `"¡Chispas!"`).
4. Observed (Mobile source inspection, native runtime blocked): `MOB-006` passes raw `search` without `useDebounce` and lists all 8 `STATUS_CONFIG` statuses (including `Pendiente`, `Cerrado`, `Rechazado`, `Cancelado`) inside `FilterDrawerBar` despite querying only `ASSIGNED,IN_PROGRESS,RESOLVED,APPROVED`. `MOB-016` likewise lacks a top reopen banner and renders `"Reporte no encontrado"` on reassigned 403 (`UX-021`).
5. Owner: Technician queue & detail clarity follow-up (UX-015 triage). Acceptance: Surface a `"Reabierto"` badge/banner with the latest reopen reason on reopened jobs, debounce `MOB-006` search and restrict its status filter to active technician statuses.

### Mobile B12 inspection (`MOB-006`, `MOB-011`, `MOB-016`) and OS gaps

- **`MOB-006` (`(technician)/(tabs)/index.tsx`):** Lists `ASSIGNED,IN_PROGRESS,RESOLVED,APPROVED` with `TabSwitcher`, `FilterDrawerBar` and `Pagination`. Gaps: un-debounced search, all 8 statuses in filter sheet, no reopened cue (`UX-029`), mixes `APPROVED` previews without badge (`UX-011`), fault-only stats (`UX-010`), `isError` fallback (`UX-009`), and Impact filter shown on Services.
- **`MOB-011` (`(technician)/(tabs)/history.tsx`):** Covered in Session 06 (`UX-017`: un-debounced search, no filter drawer, no filtered-zero copy; `UX-009` error fallback).
- **`MOB-016` (`report-details.tsx`, `add-work-log-sheet.tsx`, `report-transition-sheet.tsx`):** Supports read-only `queuePreview`, `Iniciar`/`Resolver` sheets and `Agregar Comentario`. Gaps: `UX-018` (P1 `"Agregar Comentario"` shown on any status/unassigned), `UX-028` (`AddWorkLogSheet` never resets state, 5-char min mismatch, error never cleared, `"manager"` copy), `UX-029` (no reopen callout), `UX-020` (`requiresManagerAttention` hidden), `UX-021` (reassigned 403 → `"Reporte no encontrado"`).
- **Android blocked:** `adb.exe devices -l` returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** On Android and iOS in light and dark themes, verify `MOB-006` search keystroke behavior and `APPROVED` preview card comprehension, `AddWorkLogSheet` state persistence across two consecutive logs (`UX-028`), 1–4 char rejection (`UX-028`), `Agregar Comentario` on closed/unassigned report (`UX-018`), `Iniciar`/`Resolver` keyboard avoidance, and reassigned HTTP 403 error screen (`UX-021`).

### Execution and limits

~~~powershell
$env:NUXT_PUBLIC_API_BASE='http://127.0.0.1:4399/api'; pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session09_web.mjs
git diff --check
~~~

Single run exited 0 with all 5 test groups verified. Local captures saved in `%TEMP%` include `ux015-s09-tech-preview.png`, `ux015-s09-tech-worklog-500.png` and `ux015-s09-tech-resolved-dark.png`. Both the Nuxt dev server and mock HTTP API were stopped after execution.

Remaining web checks include both themes at both widths independently, keyboard-only `WorkLogModal` checkbox traversal, slow-loading states, assistive technology announcements and live API authorization. Session 09 handed off to Session 10 (`B15`–`B18`).


## Session 10 evidence

B15 users/technicians, B16 departments, B17 access codes and B18 statistics/exports at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright (`@playwright/test` Chromium) against an in-process synthetic mock HTTP API on `127.0.0.1:4399` at desktop light (`1366×768`). No participant sessions, live accounts or real authorization checks. `WEB-015`–`WEB-018` and `WEB-024`–`WEB-033` have partial runtime evidence; `MOB-020`–`MOB-022` are source-inspected and runtime-blocked on Android and iOS separately.

### Web B15–B18 walkthrough (`WEB-015`–`WEB-018`, `WEB-024`–`WEB-033`)

| Block & surfaces | Administrative flows & safeguards | Validation, errors & a11y |
| --- | --- | --- |
| B15 · `WEB-024`–`WEB-027` (Users) | `/head/users` (`headUsersRows: 1`) and `/manager/users` (`6` KPIs) loaded cleanly. `/manager/users/new` validated required fields and technician specialties before redirecting to `/manager/users/new-user-1`. | **UX-030 (P1):** On `WEB-026` (`UserDetail.vue#L127-L135`), `saveAccount` swallowed HTTP 500 to `console.error` AND exited edit mode silently (`accountSaveExitedSilentlyOn500: true`, `accountErrorVisible: 0`), discarding edits without feedback. |
| B16 · `WEB-028`–`WEB-031` (Departments) | `/manager/departments` loaded grid; `/manager/departments/dept-a` rendered `Reportes` & `Miembros` tables (`mgrDeptHasReportsAndMembers: true`) but exposed no Delete Department UI (`mgrDeptHasDeleteBtn: false`, **UX-031**). `DepartmentImportModal` rejected `.txt` (`"Solo se admiten archivos .xlsx."`) and handled HTTP 400 `X-Failed: 2` with downloadable result workbook (`importFailedShowsDownloadResult: true`). | `DepartmentImportModal` file `<input>` uses `class="hidden"` (`display: none`, `fileInputHidden: true`), blocking keyboard Tab access (**UX-031**). `DepartmentDetail` silent save failures documented in `UX-022`. |
| B17 · `WEB-032`–`WEB-033` (Access codes) | `/manager/access-codes` 2-click delete + `Deshacer` toast restored the row (`undoBtnVisible: true`, `rowsAfterUndo: 1`). `/manager/access-codes/new` generated `TECH-2026-ABCD` and rendered the copy view cleanly. | `executeDelete` swallows DELETE errors to `console.error` and never refreshes stats; `copyCode` lacks `try/catch` (**UX-030**). `WEB-033` `<input type="date">` lacks `min` (`dateHasMinAttr: false`), empty submit says `"Selecciona una opción..."`, header has `".."` typo (`hasDoublePeriodTypo: true`), `"Área seleccionado"` mismatch and dev-facing fallback (`"Revisa el backend o el endpoint."`, **UX-031**). |
| B18 · `WEB-015`–`WEB-018` & `/manager/stats` | `ReportExportModal` exported `.xlsx` after choosing a preset period. Confirmed `/manager/stats` renders heading-only stub (`statsStubOnlyHeading: true`). | **UX-031:** `ReportExportModal` disabled export until a preset `Periodo` was picked (`exportDisabledWithoutPeriod: true`) and then **dropped** active table `startDate`/`endDate` filters (`exportQueryPath: /api/reports/export?type=FAULT&period=7d`, `exportDroppedTableDateFilter: true`); HTTP 500 JSON under `responseType: 'blob'` surfaced `null` error text (`export500ErrorText: null`). |

### Findings and acceptance checks

**UX-030 · P1 · Manager, Department Head · WEB-026, WEB-032, MOB-020–022 · Silent admin save/delete failures on web and mobile B15/B16 error, contrast and scope gaps**

1. On `WEB-026`, edit Account Info and trigger HTTP 500 on `PATCH /users/:id/edit`; inspect `WEB-032` `executeDelete`/`copyCode` and `MOB-020`–`MOB-022`.
2. Expected (Nielsen #1, #5, #9; WCAG 1.4.3): Failed admin saves/deletes stay in edit mode or restore state with actionable Spanish errors, stats stay synchronized, and mobile admin screens clarify scope and handle errors/dark mode cleanly.
3. Observed (Web runtime): `UserDetail.vue#L127-L135` (`saveAccount`) catches HTTP 500 with `console.error` only and still sets `isEditingAccount.value = false` (`accountSaveExitedSilentlyOn500: true`, `accountErrorVisible: 0`), losing edits silently. `access-codes/index.vue#L199-L210` swallows DELETE errors to `console.error`, omits `manager-access-codes-stats` refresh, and calls `navigator.clipboard.writeText()` without error handling.
4. Observed (Mobile source inspection, native runtime blocked): `MOB-020` and `MOB-022` ignore `isError` on lists/stats (`UX-009`), Head users refresh omits `refetchMyDepartments()`, and `MOB-021` (`user-details.tsx`) renders 4 unthemed black `<Ionicons>` in dark mode, toggles `isActive: false` without confirmation and omits Role/Specialties/Department editing. All three overlap web-owned B15/B16 scope (`REPORTING.md`).
5. Owner: Admin error-handling follow-up + `PROD-016` mobile B15/B16 scope decision. Acceptance: Keep `UserDetail` in edit mode on error with inline alert, surface `WEB-032` delete/clipboard errors and refresh stats, and resolve mobile B15/B16 error/contrast/scope gaps.

**UX-031 · P2 · Manager · WEB-015–018, WEB-030–031, WEB-033 · Export modal drops table date filters and hides blob error text; hidden import file input; access-code validation/copy gaps**

1. Open `ReportExportModal` from `/manager/reports/faults?startDate=2026-12-01&endDate=2026-12-23`; inspect `DepartmentImportModal` (`WEB-031`), `WEB-030`, `WEB-033` and `/manager/stats`.
2. Expected (WCAG 2.1.1; Nielsen #1, #4, #5, #9): Export honors active table date ranges or clearly explains overrides and parses Blob error JSON; file dropzones are keyboard-focusable; access-code dates prevent past selection with clean campus Spanish copy.
3. Observed (Web runtime): `ReportExportModal` requires a preset `Periodo` (`exportDisabledWithoutPeriod: true`), drops `startDate`/`endDate` (`exportDroppedTableDateFilter: true`) despite promising `"los filtros actuales de la tabla"`, and failed to display error text on HTTP 500 under `responseType: 'blob'` (`export500ErrorText: null`). `DepartmentImportModal` uses `input[type="file"].hidden` (`fileInputHidden: true`, unreachable via Tab). `WEB-030` has no Delete Department UI (`mgrDeptHasDeleteBtn: false`). `WEB-033` date input lacks `min`, empty submit says `"Selecciona una opción..."`, header says `"Personal de Mantenimiento.."`, selected area says `"Área seleccionado"`, and fallback errors mention `"backend"`/`"endpoint"`. `/manager/stats` confirmed as heading-only stub (`statsStubOnlyHeading: true`).
4. Owner: Admin polish & B18 export follow-up (UX-015 triage). Acceptance: Support exporting active table date filters and parse Blob errors in `ReportExportModal`, replace `hidden` with `sr-only` + `focus-within` on `DepartmentImportModal`, add `min` and clean copy on `WEB-033`, and decide fate of `/manager/stats/*` stubs and department deletion UI.

### Mobile B15/B16 inspection (`MOB-020`–`MOB-022`) and OS gaps

- **`MOB-020` (`(head|manager)/(tabs)/users.tsx`):** Debounced search, horizontal KPIs, inline `FilterChipRow` and `Pagination`. Gaps: ignores `isError` (`UX-009`), Head pull-to-refresh omits `refetchMyDepartments()`, and overlaps web-owned B15 scope (`UX-030`).
- **`MOB-021` (`user-details.tsx`):** Inline edit for `name`/`email`/`isActive`/password. Gaps: 4 unthemed black `<Ionicons>` in dark mode, no destructive confirmation when deactivating, no role/specialty/department edit (`UX-030`).
- **`MOB-022` (`(manager)/(tabs)/departments.tsx` + `department-details.tsx`):** Debounced search, horizontal KPIs, `Public`/`Private` chips. Gaps: ignores `isError` (`UX-009`), unthemed dark-mode icons (`UX-022`), no create/delete/head-assignment flow, and overlaps web-owned B16 scope (`UX-030`).
- **Android blocked:** `adb.exe devices -l` returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** On Android and iOS in light and dark themes, verify `MOB-020`–`MOB-022` dark-mode icon contrast, horizontal KPI scroll, deactivate toggle behavior, and HTTP 500 fallback states before confirming B15/B16 mobile retention.

### Execution and limits

~~~powershell
$env:NUXT_PUBLIC_API_BASE='http://127.0.0.1:4399/api'; pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session10_web.mjs
git diff --check
~~~

Two earlier runs failed on the 2-click delete button's changing `title` (`Confirmar eliminación`) and the missing `.input-error` on `ReportExportModal` HTTP 500; after updating those assertions, the third run exited 0 with all 4 test groups verified. Local captures saved in `%TEMP%` include `ux015-s10-dept-import-errors.png` and `ux015-s10-access-code-generated.png`. Both the Nuxt dev server and mock HTTP API were stopped after execution.

Remaining web checks include narrow dark viewports across `WEB-024`–`WEB-033`, keyboard-only modal traversal for `DepartmentSelectModal`/`DepartmentHeadSelectModal`, real Excel blob download verification, assistive technology announcements and live API authorization. Session 10 handed off to Session 11 (`B05`/`B14`).


## Session 11 evidence

B05 profile/preferences and B14 notifications at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright (`@playwright/test` Chromium) against an in-process synthetic mock HTTP API on `127.0.0.1:4399` across desktop light (`1366×768`) and narrow dark (`390×844`). No participant sessions, live accounts or real authorization checks. `WEB-010` and `WEB-023` have partial runtime evidence; `MOB-008`, `MOB-018` and `MOB-019` are source-inspected and runtime-blocked on Android and iOS separately.

### Web B05/B14 walkthrough (`WEB-010`, `WEB-023`)

| Surface & flow | Core behavior & controls | Errors, a11y & cross-role checks |
| --- | --- | --- |
| `WEB-010` · Profile (`/{role}/profile`) | `AvatarEditorModal` opened cleanly (`avatarModalOpened: true`); `PushNotificationToggle` rendered accessible `role="switch"` (`pushSwitchPresent: true`) with clear permission guidance and toast feedback. Technician specialties showed text labels (`techSpecialtiesShowTextLabels: true`). | **UX-033 (P1):** `UserProfile.vue#L100-L125` (`saveProfile`) caught HTTP 500 with `console.error` only and **exited edit mode silently** (`profileExitedEditSilentlyOn500: true`, `visibleProfileError: 0`). `handleAvatarSave` also swallows errors; camera button lacked `aria-label` (`avatarCameraHasAriaLabel: false`). |
| `WEB-023` · Notifications (`/{role}/notifications`) | Populated list rendered messages cleanly; `Más opciones` → `Limpiar todo` opened confirmation modal (`clearModalVisible: true`) and transitioned to empty state (`emptyAfterClear: true`). | **UX-034 (P2):** Under HTTP 500 in narrow dark (`390×844`), `NotificationsView.vue` ignored its `error` ref and rendered `NotificationsEmptyState` (`showsEmptyStateOn500: true`) with no `Reintentar` (`hasRetryOn500: false`). Per-card actions (`Marcar como leída`/`Eliminar`) had **0 visible card buttons** (`visiblePerCardActionButtons: 0`), hidden behind right-click `@contextmenu` only. Action errors are swallowed to `console.error`; `sw.ts` hardcodes `/member/...` relying on middleware rewrite. |

### Findings and acceptance checks

**UX-032 · P1 · All roles · MOB-018, MOB-019 · Mobile notifications are blank stubs for 3 of 4 roles and Technician screen lacks read/delete/real-time/push/error handling**

1. Inspect `MOB-019` (`src/app/{(member),(head),(manager)}/notifications.tsx`) and `MOB-018` (`src/app/(technician)/notifications.tsx`).
2. Expected (Nielsen #1, #4, #9): Tapping the `TopAppBar` bell icon opens a working notification center for every role with read/clear actions, error recovery and live/push awareness.
3. Observed (Mobile source inspection, native runtime blocked): `MOB-019` exposes blank screens showing only `<StyledText variant="h1">Notificaciones</StyledText>` to Member, Department Head and Manager despite a live bell icon in `TopAppBar`. `MOB-018` (Technician) lists paginated notifications, but ignores `isError` (showing `"Todo bajo control."` on HTTP 500), lacks mark-as-read, mark-all-as-read, delete, clear-all, Socket.IO updates and native push, and `TopAppBar` has no unread badge for any role.
4. Owner: Mobile notifications implementation follow-up (UX-015 triage). Acceptance: Reuse a shared notification screen across all four roles with error/retry, mark-as-read/delete controls and unread badge, or hide the bell until implemented.

**UX-033 · P1 · All roles · WEB-010, MOB-008 · Web profile/avatar saves swallow errors and exit edit mode; mobile profile uses unthemed dark-mode icons, icon-only specialties and lacks theme/push controls**

1. On `WEB-010` (`/member/profile`), edit profile and trigger HTTP 500 on `PATCH /users/me/edit`; inspect `UserProfile.vue` and `MOB-008` (`my-profile.tsx`).
2. Expected (Nielsen #1, #9; WCAG 1.4.3, 4.1.2): Failed profile/avatar saves remain in edit mode with clear Spanish error feedback, icon buttons have accessible names, and mobile maintains dark-mode contrast and readable specialty labels.
3. Observed (Web runtime): `UserProfile.vue#L100-L125` (`saveProfile`) caught HTTP 500 with `console.error` only and still set `isEditing.value = false` (`profileExitedEditSilentlyOn500: true`, `visibleProfileError: 0`), losing edits silently (same pattern as `UX-030`). `handleAvatarSave` also swallows errors, and `"Cambiar avatar"` button lacks `aria-label` (`avatarCameraHasAriaLabel: false`).
4. Observed (Mobile source inspection, native runtime blocked): `my-profile.tsx` surfaces mutation errors via `AlertProvider`, but renders unthemed black `<Ionicons>` in dark mode, renders Technician specialties as icon-only `<Tag>`s without text labels, and omits manual theme selection or push preferences.
5. Owner: Profile & preferences follow-up (UX-015 triage). Acceptance: Keep `UserProfile.vue` in edit mode on error with inline alert, add avatar save error feedback and `aria-label`, theme mobile icons, and add text labels to mobile specialty tags.

**UX-034 · P2 · All roles · WEB-023 · Web notifications mask HTTP 500 as empty state, hide per-card actions behind right-click only and swallow action errors**

1. Load `/member/notifications` (`WEB-023`) populated and under HTTP 500 (`390×844` dark); inspect `NotificationsView.vue` and `sw.ts`.
2. Expected (WCAG 2.1.1; Nielsen #1, #7, #9): Failed loads show `ErrorState` with retry, per-card actions are operable via touch and keyboard without right-click, and failed read/delete/clear calls inform the user.
3. Observed (Web runtime): HTTP 500 rendered `NotificationsEmptyState` (`showsEmptyStateOn500: true`, `hasRetryOn500: false`) because `error` ref is never rendered in template (`UX-009`). Cards expose `visiblePerCardActionButtons: 0`, hiding `Marcar como leída` and `Eliminar` behind `@contextmenu` right-click only. Mutation errors only log to `console.error`, and `sw.ts` hardcodes `/member/...` URLs relying on middleware rewrite.
4. Owner: Web notifications follow-up (UX-015 triage). Acceptance: Render `ErrorState` with retry on load error, add a visible keyboard/touch per-card action button, toast/alert failed mutations, and add an unread badge to the navbar bell.

### Mobile B05/B14 inspection (`MOB-008`, `MOB-018`, `MOB-019`) and OS gaps

- **`MOB-008` (`my-profile.tsx`):** Profile view, inline edit (`name`/`email`/`password`) and SVG `AvatarEditor`. Gaps: unthemed dark-mode `<Ionicons>`, icon-only Technician specialty tags, no manual theme override or push settings (`UX-033`).
- **`MOB-018` (`(technician)/notifications.tsx`):** Paginated list, pull-to-refresh, empty CTA to home. Gaps: ignores `isError` → `"Todo bajo control."`, no mark-as-read/delete/clear-all, no Socket.IO, no push (`UX-032`).
- **`MOB-019` (`(member|head|manager)/notifications.tsx`):** **P1** blank title-only stubs reachable from `TopAppBar` bell (`UX-032`).
- **Android blocked:** `adb.exe devices -l` returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** On Android and iOS in light and dark themes, verify `MOB-008` dark-mode icon contrast, `AvatarEditor` sheet scroll and password keyboard avoidance, `MOB-019` bell navigation for Member/Head/Manager, and `MOB-018` tap-to-report navigation and HTTP 500 fallback.

### Execution and limits

~~~powershell
$env:NUXT_PUBLIC_API_BASE='http://127.0.0.1:4399/api'; pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session11_web.mjs
git diff --check
~~~

Single run exited 0 with both test groups verified. Local captures saved in `%TEMP%` include `ux015-s11-profile-desktop.png` and `ux015-s11-notifications-500-dark.png`. Both the Nuxt dev server and mock HTTP API were stopped after execution.

Remaining web checks include live Socket.IO toast delivery, real Web Push subscription/test-push in a secure context, keyboard-only `AvatarEditorModal` traversal and live API authorization. Session 12 should review `B19` global states and `B20` design & accessibility (`WEB-034`, `WEB-035`, `WEB-036`, `MOB-023`, `MOB-024`).


## Session 12 evidence

B19 global states (`WEB-035`, `MOB-023`) and B20 design & accessibility consolidation (`WEB-034`, `WEB-036`, `MOB-024`) at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright (`@playwright/test` Chromium) against an in-process synthetic mock HTTP API on `127.0.0.1:4399` across desktop light (`1366×768`) and narrow dark (`390×844`), evaluated against `apps/web/DESIGN.md`, `apps/mobile/notes/DESIGN.md`, Nielsen heuristics and WCAG 2.2 AA. No participant sessions, live accounts or screen-reader runs. All 36/36 web surfaces now have partial runtime evidence; all 24/24 mobile surfaces are source-inspected and runtime-blocked on Android and iOS separately.

### Web B19/B20 walkthrough (`WEB-034`, `WEB-035`, `WEB-036`)

| Surface & area | Runtime observations (Playwright) | Source & standard gaps |
| --- | --- | --- |
| `WEB-034` · `/credits` | Anonymous visit redirected to `/auth/login` (`anonCreditsUrl: .../auth/login`). Authenticated narrow dark (`390×844`) rendered `"Créditos"` without horizontal overflow (`hasHorizontalOverflow: false`), `mainCount: 0` and 1 empty table header (`emptyThCount: 1`, `ths: ["Nombre", "Github", "Github", ""]`). | `pages/credits.vue` uses hardcoded `text-zinc-800 dark:text-zinc-200` on `<h1>` instead of `text-on-surface`, and fixed dark `devicon:github` icons lose contrast on dark table rows (`UX-036`, `UX-037`). |
| `WEB-035` · `error.vue`, `Toast.vue`, offline/PWA | Visiting `/member/nonexistent-route-404` rendered `404` (`h1: "Esta página no existe o ya no está disponible."`, `mainCount: 0`, decorative `imgAlt: "Alien 3D"`). Member shortcuts linked to `/member/new-fault` and `/member/new-service`; clicking `"Reportar una falla"` navigated to `/member/new-fault` and **stayed stuck on 404** (`stillShows404: true`). `"Volver al Inicio"` recovered to `/member`. Under `context.setOffline(true)` (`navigatorOnLine: false`), no offline banner appeared (`hasOfflineText: false`). Undo `Toast.vue` on `/manager/access-codes` had `role: null`, `ariaLive: null`, `hasDismissBtn: false`. | `error.vue#L81,L87` hardcode broken member paths; `apps/web/app` has 0 `online`/`offline` listeners; `usePwa.ts` has 0 consumers; `sw.ts` precaches static assets only without offline fallback; `Toast.vue` omits `role="status"`, `aria-live="polite"` and manual close (`UX-035`). |
| `WEB-036` · Contrast, landmarks, focus, motion | `htmlLang: null` on `/auth/login` and `/member`. `/member` had `main: 0`, `skipLinks: 0`, and `inputOutlineOnFocus: { outlineStyle: "none" }`. Computed light-mode WCAG 1.4.3 contrasts: `.btn--secondary` (`#fff` on `#ff9f1c`, 16px bold) = **2.05:1**, `.btn--danger` (`#fff` on `#ff6b6b`) = **2.78:1**, `.input-error` (`#ff6b6b` on `#fafafa`) = **2.66:1**, `.btn--primary` (`#fff` on `blue-500` `oklch(0.623 0.214 259.815)`) ≈ **3.68:1** (all fail 4.5:1 AA normal text). | `nuxt.config.ts` omits `htmlAttrs: { lang: 'es' }`; 0/6 layouts and `error.vue` use `<main>`; `AppNavbar.vue` uses `<div>` instead of `<header>`; 0 skip links; 0 `:focus-visible` rules while `main.css` strips outlines with `outline-none`/`outline-0`; 0 `role="dialog"`/`aria-modal` across 16 `Modal.vue` consumers; `prefers-reduced-motion` exists only in `Skeleton.vue` (`UX-036`, `UX-037`). |

### Findings and acceptance checks

**UX-035 · P1 · All roles · WEB-035, MOB-023 · Broken `error.vue` member recovery links, silent offline state on both clients, and mobile missing error-boundary/`+not-found`/inline-retry recovery**

1. Trigger 404 on `/member/nonexistent-route-404`, click `"Reportar una falla"`, toggle offline (`context.setOffline(true)`), and trigger `Toast.vue` on `/manager/access-codes`; inspect `error.vue`, `usePwa.ts`, `sw.ts`, `Toast.vue` and mobile `MOB-023` (`_layout.tsx`, `alert-context.tsx`, `alert-component/index.{android,ios}.tsx`).
2. Expected (Nielsen #1, #5, #9; WCAG 2.2.1, 4.1.3): 404 shortcuts resolve to valid routes via `clearError`, offline loss is surfaced on both clients, toasts announce politely and can be dismissed, and mobile handles unmatched routes, crashes and failed queries with inline retry.
3. Observed (Web runtime): `error.vue#L81,L87` link Member to `/member/new-fault` and `/member/new-service`; clicking `"Reportar una falla"` stayed on 404 (`stillShows404: true`). Offline simulation showed no indicator (`navigatorOnLine: false`, `hasOfflineText: false`), `usePwa.ts` has 0 consumers, and `Toast.vue` rendered with `role: null`, `ariaLive: null`, `hasDismissBtn: false`.
4. Observed (Mobile source inspection, native runtime blocked): `apps/mobile/src/app` has no `+not-found.tsx` and no `ErrorBoundary`; 0 `NetInfo`/offline checks exist; global `QueryCache`/`MutationCache` `onError` (`_layout.tsx#L46-L61`) fires a generic single-slot `AlertProvider` modal with `"Aceptar"` only (no retry, concurrent failures overwrite each other), while screens ignore `isError` (`UX-009`). Android `alert-component/index.android.tsx` ignores the `destructive` prop that iOS passes as `role="destructive"`.
5. Owner: Global recovery & offline follow-up (UX-015 triage). Acceptance: Fix `error.vue` member routes with `clearError`, add `role="status"`/`aria-live="polite"` and close button to `Toast.vue`, add offline banners on web and mobile, add mobile `+not-found.tsx`, `ErrorBoundary`, inline error/retry component and Android destructive button styling.

**UX-036 · P1 · All roles · WEB-036, WEB-034, MOB-024 · Severe WCAG 1.4.3 button/error contrast failures across both clients, dark-mode spinner/icon invisibility, and deprecated Alan Sans font still active on mobile**

1. Measure computed button and error contrasts on web light mode (`1366×768`) and inspect `main.css`, `pages/credits.vue`, `apps/mobile/src/components/common/button.tsx`, `_layout.tsx`, `constants/theme.ts`, `styled-text.tsx` and `empty-state.tsx`.
2. Expected (WCAG 1.4.3 AA ≥ 4.5:1 normal text; `apps/web/DESIGN.md`; `apps/mobile/notes/DESIGN.md`): Primary, secondary, danger buttons and inline error text meet AA contrast; dark-mode spinners and icons remain visible; mobile removes deprecated Alan Sans per its design guide.
3. Observed (Web runtime): `.btn--secondary` measured **2.05:1** (`#fff` on `#ff9f1c`), `.btn--danger` measured **2.78:1** (`#fff` on `#ff6b6b`), `.input-error` on `#fafafa` measured **2.66:1**, and `.btn--primary` (`#fff` on `blue-500`) is ~**3.68:1**. `WEB-034` `/credits` hardcodes `text-zinc-800 dark:text-zinc-200` and fixed dark `devicon:github` icons.
4. Observed (Mobile source inspection, native runtime blocked): `button.tsx` mirrors the same failing white-on-orange (`bg-brutalist-orange`), white-on-red (`bg-red-400`, also inconsistent with `bg-danger`) and white-on-blue (`bg-primary`) pairs. `Button.Spinner` (`button.tsx#L197`) hardcodes `#09090b` for `variant === 'nothing'`, which renders **black-on-black** against dark `bg-surface-container` (`#101013`). Unthemed dark-mode `<Ionicons>` recur across `MOB-008`, `MOB-009`, `MOB-021` and `MOB-022`. Despite `apps/mobile/notes/DESIGN.md` declaring Alan Sans deprecated, `_layout.tsx#L77-L78`, `theme.ts#L130-L131`, `styled-text.tsx#L53-L55` and `empty-state.tsx#L25` still load and apply it. (Deprecated color tokens check passed: 0 usages in `apps/mobile/src`.)
5. Owner: Design system token & contrast follow-up (`DS-019` / design-system remediation). Acceptance: Darken button/error foreground-background pairs (or switch secondary/yellow/danger to dark `#09090b` text where appropriate) to reach ≥ 4.5:1, theme `Button.Spinner` and all mobile `<Ionicons>` via `colors.onSurface`, and remove Alan Sans from mobile.

**UX-037 · P2 · All roles · WEB-036, WEB-034, WEB-035, MOB-024 · Systemic accessibility gaps: missing `<html lang>`, `<main>` landmarks, skip links, `:focus-visible`, reduced motion, dialog ARIA, and native `Button`/`Box` roles**

1. Inspect landmarks, `<html lang>`, focus outlines, reduced motion and dialog ARIA on web (`/auth/login`, `/member`, `/credits`, `/member/reports/rep-1`, `error.vue`) and native accessibility props/motion across `apps/mobile/src`.
2. Expected (WCAG 1.3.1, 2.3.3, 2.4.1, 2.4.3, 2.4.7, 3.1.1, 4.1.2): Pages declare `lang="es"`, expose `<header>`/`<main>`/`<footer>` landmarks and a skip link, show clear `:focus-visible` indicators, honor reduced motion, trap focus with `role="dialog"`/`aria-modal="true"` on modals, and expose semantic roles on native touch targets.
3. Observed (Web runtime & source): `htmlLang: null` across routes (`nuxt.config.ts` omits `htmlAttrs: { lang: 'es' }`). 0/6 layouts and `error.vue` render `<main>` (only `login.vue`, `verify-email.vue` and excluded `docs/[...slug].vue` do); `AppNavbar.vue` lacks `<header>`; 0 skip links exist; `main.css` strips focus outlines (`outline-none`/`outline-0`, confirmed `outlineStyle: "none"` on focused input) with 0 `:focus-visible` rules; 0 `role="dialog"`/`aria-modal="true"` exist across 16 `Modal.vue` consumers and inline lightboxes; `WEB-034` has an empty `<th></th>`; `error.vue` sets `alt="Alien 3D"` on decorative art; `prefers-reduced-motion` is honored only in `Skeleton.vue` (not `main.css`, `Modal.vue`, `Toast.vue` or `AppNavbar.vue`).
4. Observed (Mobile source inspection, native runtime blocked): `Button` (`button.tsx`, 18 consumers) and pressable `Box` (`box.tsx`, 10 consumers) use `GestureDetector` (`Gesture.Tap()`) with **no `accessibilityRole="button"`, `accessible={true}` or `accessibilityState`**. 0 `useReducedMotion`/`AccessibilityInfo` checks exist across `Skeleton.tsx`, `Button.Spinner`, `Button`/`Box` press animations and `PullToRefresh`. `ActionText` fixes `lineHeight: 24`, risking line overlap at 200% OS font scaling.
5. Owner: Cross-client accessibility foundation follow-up (UX-015 triage). Acceptance: Add `lang="es"`, `<main>`, `<header>`, skip link, `:focus-visible` ring, `prefers-reduced-motion` guards and accessible dialog focus-trap to web; add `accessibilityRole`/`accessibilityState` and reduced-motion guards to mobile `Button`, `Box`, `Skeleton` and `PullToRefresh`.

### Consolidated repeated component defects (Web & Mobile)

| Shared component / pattern | Affected consumers | Consolidated defects & finding IDs |
| --- | --- | --- |
| Web `main.css` tokens & controls | All 36 web surfaces | Contrast failures on `.btn--secondary` (2.05:1), `.btn--danger` (2.78:1), `.input-error` (2.66:1), `.btn--primary` (~3.68:1); `outline-none` with 0 `:focus-visible`; no reduced-motion guard (`UX-036`, `UX-037`). |
| Web layouts & `AppNavbar.vue` / `Footer.vue` | All 6 layouts + `error.vue` | 0 `<main>`, 0 `<header>`, 0 skip links, `htmlLang: null`; raw `<a href>` on bell/profile; no unread badge; 6 dead `#` footer links; drawer lacks focus trap (`UX-007`, `UX-008`, `UX-037`). |
| Web `Modal.vue` & inline lightboxes | 16 `Modal.vue` consumers + 2 lightboxes | 0 `role="dialog"` / `aria-modal="true"`, no focus trap/return, shared `errorMessage` leak on `Escape`, no reduced-motion guard (`UX-016`, `UX-021`, `UX-023`, `UX-037`). |
| Web `Pagination.vue` & narrow table filters | 17 `Pagination` consumers; 13 `TableColumnFilter` consumers | Icon-only prev/next buttons lack `aria-label`, active page lacks `aria-current="page"`; narrow viewports hide all column filters (`UX-019`). |
| Web silent error swallowing & `alert()` | `UserProfile`, `UserDetail`, `DepartmentDetail`, `NotificationsView`, `access-codes`, `FaultForm`, `ServiceForm`, manager faults | `catch` logs to `console.error` and silently exits edit mode or shows `EmptyState`; 3 forms/queues still call native `alert()`; stats 500 falls back to `0` (`UX-009`, `UX-014`, `UX-022`, `UX-030`, `UX-033`, `UX-034`). |
| Mobile `Button` & `Box` | 18 `Button` + 10 `Box` consumers | `GestureDetector` without `accessibilityRole="button"` / `accessibilityState`; contrast failures on orange/red/blue; dark-mode `Button.Spinner` `#09090b` on `#101013`; no reduced motion (`UX-036`, `UX-037`). |
| Mobile `QueryCache` + `AlertProvider` + ignored `isError` | All 15+ list/detail/admin screens | Screens ignore `isError` → `0` KPIs + `EmptyState` or `"Reporte no encontrado"`; global `AlertContext` single slot overwrites concurrent errors with `"Aceptar"` only (no retry); Android ignores `destructive` (`UX-009`, `UX-021`, `UX-035`). |
| Mobile sheets & unthemed icons | `ReportTransitionSheet`, `AssignTechnicianSheet`, `AddWorkLogSheet`, `my-profile`, `user-details`, `department-details`, `new-report-form` | Sheets do not clear errors on typing or reset state cleanly (`UX-023`, `UX-025`, `UX-026`, `UX-028`); unthemed dark-mode `<Ionicons>` recur across 4 screens (`UX-016`, `UX-022`, `UX-030`, `UX-033`). |

### Mobile B19/B20 inspection (`MOB-023`, `MOB-024`) and OS gaps

- **`MOB-023` (`_layout.tsx`, `alert-context.tsx`, `alert-component`, `Skeleton`, `EmptyState`, `PullToRefresh`):** No `+not-found.tsx`, no `ErrorBoundary`, no `NetInfo` offline banner, single-slot `AlertContext` without retry, Android `AlertComponent` ignores `destructive` (`UX-035`).
- **`MOB-024` (`theme.ts`, `use-theme.ts`, `global.css`, `Button`, `Box`, `StyledText`, `ActionText`, `KeyboardAvoidingView`):** 0 deprecated color token usages (pass). Gaps: white-on-orange/red/blue `Button` contrast, invisible dark-mode `Button.Spinner`, deprecated Alan Sans still loaded/used, unthemed dark-mode icons (`UX-036`), `Button`/`Box` missing native accessibility roles, 0 reduced-motion checks, and fixed `lineHeight: 24` on `ActionText` (`UX-037`).
- **Android blocked:** `adb.exe devices -l` (via `%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe`) returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** On Android and iOS in light and dark themes, verify TalkBack/VoiceOver traversal of `Button` and `Box`, OS Reduce Motion behavior on `Skeleton`/`Button.Spinner`/`PullToRefresh`, 200% OS font scaling on `ActionText`/`StatCard`/`CustomTabBar`, `KeyboardAvoidingView` on auth/forms, offline airplane-mode error recovery, and `AlertComponent` destructive styling on Android vs iOS.

### Execution and limits

~~~powershell
$env:NUXT_PUBLIC_API_BASE='http://127.0.0.1:4399/api'; pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session12_web.mjs
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" devices -l
git diff --check
~~~

Earlier script runs fixed Playwright resolution (`@playwright/test`), session cookie names (`authToken`/`authUser`), and the access-code delete button title (`Eliminar clave de acceso`); the final run exited 0 with all checks verified. Local captures saved in `%TEMP%` include `ux015-s12-error-404.png` and `ux015-s12-credits-dark.png`. Both the Nuxt dev server and mock HTTP API were stopped after execution.

Remaining web checks include full-page automated axe-core scans across all 36 routes, screen-reader (NVDA/VoiceOver) verification, keyboard-only traversal of every modal/popover, and dark-mode contrast checks for every status badge/tag. Session 13 should execute cross-role end-to-end journeys for both report types (fault and routine service), including exceptional paths and evidence gaps.


## Session 13 evidence

Cross-role end-to-end journeys at `c58f362` on `docs/cucsur-ux-015-audit-scope`. Reviewer walkthrough on Windows with Playwright (`@playwright/test` Chromium, 5 isolated role browser contexts: Member, Department Head, Manager, Technician A, Technician B, desktop `1366×768`) against a stateful in-process mock HTTP API on `127.0.0.1:4399` mirroring `apps/api/src/modules/reports/reports.service.ts` transitions, evidence upload/download (`POST /upload`, `GET /upload/evidence/:reportId/:evidenceId`), role visibility (`fullReportScope` + `specialtyQueuePreview`), and exact notification triggers (`createAndSend` / `createAndSendToRole`). No participant sessions, live database/PostgreSQL, live Socket.IO/Web Push delivery or native devices. Coverage denominators remain 36/36 web partial (0/36 complete) and 24/24 mobile blocked per OS (Android and iOS separately).

### Cross-role handoff matrix (Web runtime & API inspection)

| Journey & handoff | State & current owner | Notifications emitted (API source + runtime) | Status comprehension, next action & recovery |
| --- | --- | --- | --- |
| **J1 · Fault with evidence (`rep-0001`)** — Member submit → Head approve → Manager prioritize/assign → Tech A start/log/resolve → Manager close | `PENDING_APPROVAL` (Head) → `APPROVED` (Manager) → `ASSIGNED` / `IN_PROGRESS` (Tech A) → `RESOLVED` (Manager) → `CLOSED` (none) | **Only 2 of 5 handoffs notified:** Tech A on assign (`¡Se te ha asignado un nuevo reporte!`) and Manager on work log with `requiresManagerAttention: true`. **0** notifications to Head on create, **0** to Manager on approve or resolve, and **`0` total to Member across the entire lifecycle** (`UX-038`). | Fault creation redirects cleanly to `/member/reports/rep-0001` with 1 uploaded PNG (`headEvidenceLoaded: true`). However, `ReportDetail.vue` never states who currently owns the next action (`UX-039`); Member only learns of closure by polling `/member`. |
| **J2 · Routine service (`rep-0012`)** — Member submit → Manager assign → Tech A start/resolve → Manager close | `APPROVED` (Manager, bypasses Head) → `ASSIGNED` → `IN_PROGRESS` → `RESOLVED` → `CLOSED` | Tech A notified on assign; **0** notifications to Manager on direct service arrival or resolution; **`0` to Member** (`UX-038`). | Submitting without `"Detalles (Opcional)"` reproduced `UX-012` (HTTP 400 + generic native `alert()`). After retry with description, `ServiceForm` redirected to `/member` (`Fallas` tab) without toast (`UX-013`), hiding the newly created service until the user switches tabs. |
| **J3 · Head rejection (`rep-0019`)** — Member submit → Head reject with reason → Member inspect | `PENDING_APPROVAL` → `REJECTED` (terminal per A18) | **`0` notifications to Member** (`UX-038`). | Member sees `Rechazado` tag at top, but the Head's reason (`"Falta especificar el número exacto de aula."`) is buried in the bottom `Historial del Reporte` timeline at **`y = 1117px`** (below the 768px desktop fold) with **`0` resubmit/new-report recovery CTAs** (`UX-024`, `UX-039`). |
| **J4 · Manager reassignment (`rep-0022`)** — Tech A assigned/started → Manager reassigns Tech B | `IN_PROGRESS` (Tech A) → `ASSIGNED` (Tech B) | Tech B notified (`Se te ha reasignado un reporte.`); **Tech A receives `0` removal notification** (`UX-038`), keeping only their stale `"¡Se te ha asignado un nuevo reporte!"` entry. | Following the stale link to `/technician/reports/rep-0022` returned HTTP 403 and rendered generic `"¡Chispas!"` (`"No pudimos cargar la información de este reporte o no tienes permisos para verlo."`), conflating reassignment with server errors (`UX-021`). Tech B saw raw user IDs (`usr-tech-a` → `usr-tech-b`) in history (`UX-025`). |
| **J5 · Manager reopen (`rep-0022`)** — Tech B resolves → Manager reopens with reason → Tech B re-resolves → Manager closes | `RESOLVED` → `IN_PROGRESS` (Tech B) → `RESOLVED` → `CLOSED` | Tech B notified with reason (`El reporte #REP-0022 fue reabierto: ...`). **0** notification to Manager on re-resolution; **0** to Member on closure (`UX-038`). | `/technician` home displayed **no `"Reabierto"` badge** (`techBHasReopenedBadgeOnHome: false`), and on `/technician/reports/rep-0022` the reopen reason sat at **`y = 2018px`** in the bottom timeline (`UX-029`, `UX-039`). |
| **J6 · Member cancellation (`rep-0036`, `rep-0039`)** — Cancel `PENDING_APPROVAL` fault vs `APPROVED` service | `PENDING_APPROVAL` → `CANCELLED`; `APPROVED` service blocks Member cancel | **`0` notifications to Head** when Member cancels a pending fault (`UX-038`). | Member cancelled `rep-0036` cleanly; on `APPROVED` service `rep-0039`, `Cancelar` was correctly hidden (`memberCanCancelApprovedService: false`), matching A18 manager-only cancellation policy. |

### Findings and acceptance checks

**UX-038 · P1 · All roles · WEB-019–WEB-023, MOB-014–MOB-019, API `ReportsService` · Silent cross-role handoffs: Member, Department Head, Manager and displaced Technician receive zero notifications on critical lifecycle transitions**

1. Inspect `apps/api/src/modules/reports/reports.service.ts` (`createAndSend` / `createAndSendToRole` call sites) and trace all 6 cross-role journeys across isolated web sessions (`rep-0001`, `rep-0012`, `rep-0019`, `rep-0022`, `rep-0036`).
2. Expected (Nielsen #1; `docs/PROJECT_CONTEXT.md` handoff traceability): Each role owning the next action—and the submitting Member on decision/closure—receives timely notification of state changes, and a reassigned Technician is informed rather than left with a broken link.
3. Observed (API source inspection + Web runtime): Across all 11 report operations, `ReportsService` emits notifications on only 4 (`assign`, `reassign` [new technician only], `reopen`, and `addWorkLog` when `requiresManagerAttention: true`). Consequently: **Member** received `0` notifications across both happy paths, rejection and closure (`memberTotalNotifsAcrossEntireLifecycle: 0`, `memberNotifsForJ2: 0`, `memberNotifsForJ3: 0`); **Head** received `0` notifications on new `PENDING_APPROVAL` faults or cancellations; **Manager** received `0` notifications when faults were approved, when routine services arrived directly in `APPROVED`, or when jobs reached `RESOLVED` awaiting verification; and **displaced Tech A** received `0` notification on reassignment, leaving their earlier assignment notification pointing to an HTTP 403 `"¡Chispas!"` error. On mobile, `MOB-019` compounds this with blank notification stubs for Member, Head and Manager (`UX-032`).
4. Owner: API + Cross-client lifecycle notifications follow-up (UX-015 triage; coordinate with `cucsur-api`, `WEB-023` and `MOB-018`/`MOB-019`). Acceptance: Emit notifications for key handoffs (Head on `PENDING_APPROVAL` create; Member on `APPROVED`, `REJECTED` with reason, `CLOSED` and Manager `CANCELLED`; Manager on `APPROVED` arrival and `RESOLVED`; displaced Technician on `reassign`), surface unread counts on both navbars, and render a clear `"Este reporte fue reasignado"` recovery message on 403.

**UX-039 · P2 · All roles · WEB-019–WEB-022, MOB-014–MOB-017 · Report detail omits explicit current-owner / next-action guidance and buries rejection/reopen reasons below the fold without recovery CTAs**

1. Trace `WEB-019`–`WEB-022` across J1–J6 (especially `rep-0019` rejected and `rep-0022` reopened) and inspect `apps/web/app/components/reports/ReportDetail.vue` and `apps/mobile/src/components/reports/report-details.tsx`.
2. Expected (Nielsen #1, #6, #9; `docs/PROJECT_CONTEXT.md`): Every handoff makes the current owner and next action visible near the top of the detail view, surfaces rejection/reopen reasons prominently above the fold, and offers clear recovery when a report ends in `REJECTED`.
3. Observed (Web runtime + Mobile source inspection): Neither client renders an ownership/next-action banner (e.g., *"Esperando revisión del Jefe de Departamento"*, *"En cola de asignación de Servicios Generales"*, *"Pendiente de verificación por Servicios Generales"*). Users see only a status chip and must scroll to the bottom `Historial del Reporte` timeline—measured at **`y = 1117px`** for Member rejection reason (`rep-0019`) and **`y = 2018px`** for Technician reopen reason (`rep-0022`) on `1366×768`. Rejected reports show `0` recovery CTAs (`hasResubmitAction: 0`) and do not explain that `REJECTED` is final.
4. Owner: Report detail comprehension follow-up (UX-015 triage). Acceptance: Add a compact status/owner/next-action callout banner at the top of `ReportDetail.vue` and `report-details.tsx`, pin the latest rejection/reopen/cancellation reason inside that callout, and add a `"Reportar nueva falla"` shortcut on `REJECTED` member details.

### Mobile cross-role handoff inspection (`MOB-004`–`MOB-022`) and OS gaps

- **Cross-role flow inspection (`report-details.tsx`, `new-report-form.tsx`, `notifications.tsx`):** Mobile mirrors the same API notification blind spots (`UX-038`) and missing top-level owner/reason callout (`UX-039`), compounded by three mobile-specific blockers: (1) `MOB-010` service creation fails HTTP 400 when optional description is left empty (`UX-012`); (2) `MOB-019` exposes blank notification stubs to Member, Head and Manager (`UX-032`) while `MOB-018` Technician lacks mark-as-read, Socket.IO and push; (3) `MOB-017` Manager lacks priority editing (`UX-018`) and lists inactive technicians in `AssignTechnicianSheet` (`UX-025`), while `MOB-016` Technician shows `"Reporte no encontrado"` on reassigned HTTP 403 (`UX-021`) and exposes `"Agregar Comentario"` on any status (`UX-018`).
- **Android blocked:** `adb.exe devices -l` returned no attached device or running emulator on this Windows host.
- **iOS blocked:** No attached iOS device or local iOS simulator available on Windows.
- **Required native verification per OS:** On Android and iOS against a live local API + PostgreSQL stack, execute J1–J6 across all four roles verifying photo capture/upload permissions (`MOB-009`), Head approve/reject (`MOB-015`), Manager assign/reassign/reopen/close (`MOB-017`), Technician start/work-log/resolve and reassigned 403 recovery (`MOB-016`), and notification tap routing (`MOB-018`/`MOB-019`).

### Execution and limits

~~~powershell
$env:NUXT_PUBLIC_API_BASE='http://127.0.0.1:4399/api'; pnpm --filter reportes-web dev --host 127.0.0.1 --port 4322
node <scratch>/session13_e2e.mjs
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" devices -l
git diff --check
~~~

Earlier script iterations aligned form selectors (`.fault-type-card`, `.impact-option`, `POST /upload`, `POST /reports/create`), modal confirm targeting (`div.fixed.inset-0.z-300`), and the `Bitácora` tab (`Agregar Registro`); the final run exited 0 with all 6 cross-role journeys verified. Local captures saved in `%TEMP%` include `ux015-s13-member-rejected.png` and `ux015-s13-techA-reassigned-403.png`. Both the Nuxt dev server and mock HTTP API were stopped after execution.

Remaining evidence gaps across the audit: live API + PostgreSQL end-to-end execution with real Socket.IO and Web Push delivery, real 24h SLA auto-escalation UI check (`changedBy: null`), Android and iOS physical/emulator verification across all 24 mobile surfaces (`MOB-001`–`MOB-024`), assistive-technology (NVDA/VoiceOver/TalkBack) runs, and moderated participant usability sessions.

## Session 14 synthesis

**Review · Hold the operational pilot at c58f362.** A manager can see zero work when work exists, clients allow service submissions the API rejects, and recipients can miss changes of responsibility. A supervised demonstration with synthetic data can proceed if the facilitator explains simulated delivery and avoids relying on placeholder counts. This is a UX recommendation. Release approval remains with the maintainer.

### Evidence boundary

Use the [inventory](#session-01-inventory), [coverage](#coverage-baseline), [accessibility assessment](#session-12-evidence) and [cross-role traces](#session-13-evidence) together. The session sections retain steps and observations. Temporary screenshots are local references only. Recapture sanitized evidence if unavailable.

| Target | Evidence | Remaining verification and owner |
| --- | --- | --- |
| Web | 36/36 inspected, 36 partial, 0 complete. Five isolated sessions exercised fault and service lifecycles plus rejection, reassignment, reopening and cancellation against a mock | E2E-005 repeats all six with disposable PostgreSQL and the real local API. Verify allowed and denied outcomes, 24h escalation, Socket.IO, Web Push, slow/error states, keyboard and NVDA |
| Android | 24/24 inspected, 24 blocked, 0 complete | MOB-006 records Android build and device, role journeys, TalkBack, keyboard, evidence permissions, links, reconnect and reassignment |
| iOS | Same 24 source surfaces, 24 blocked, 0 complete | MOB-006 independently records iOS build and device, VoiceOver, keyboard, permission recovery, links, reconnect and reassignment |

No participant results yet. Keep A16 device evidence and AUTH-009 real mailbox verification open. Do not infer delivery from event call sites or live authorization from mock denials.

### Remediation register

39 findings, 14 P1 including provisional UX-004, 25 P2 including partially confirmed UX-002, zero P0 or P3 recorded. Priority reflects impact, not observed frequency. Finding IDs use UX-NNN. Task IDs carry the CUCSUR prefix. Each finding has one primary row. Numeric dependencies below refer to task suffixes. Owners are proposed disciplines, pending maintainer assignment. UX tasks belong to client engineering with design review, DS to design and accessibility, API to backend, WEB and MOB to their respective client leads.

| Owner task | Priority and outcome | Findings | Regression check and prerequisites |
| --- | --- | --- | --- |
| CUCSUR-WEB-017 | P1 · Manager dashboard | UX-003 | PROD-016 defines metrics and scope first. Verify nonempty, empty, filtered and unavailable counts against authorized queues |
| CUCSUR-MOB-018 | P1 provisional · Manager start | UX-004 | After PROD-016, test alternate tabs and direct access to daily work on both OSs before confirming severity |
| CUCSUR-UX-020 | P2 · Authentication | UX-001, UX-002 | After DS-019, test neutral first input, blur, first invalid focus, cleared rejection, accessible retry and remembered email |
| CUCSUR-UX-021 | P1 · Service creation | UX-012 | Match both forms to the current DTO. Blank descriptions get inline feedback without a request and valid services reach detail |
| CUCSUR-UX-022 | P1 · Role actions | UX-018 | Check the API role/state matrix including approved faults and services. No unauthorized list fetch or unassigned work log |
| CUCSUR-UX-023 | P1 · Safe reassignment | UX-025 | After 022, exclude inactive staff, reset selection between reports and identify current and new assignees without raw IDs |
| CUCSUR-UX-024 | P1 · Home load integrity | UX-009 | Fail counts and lists separately. Retry refreshes both without showing false zero work |
| CUCSUR-WEB-025 | P1 · Technician history | UX-017 | Reach page two by keyboard, preserve filters and exclude active statuses. Check native archive scope |
| CUCSUR-UX-026 | P1 · Administrative writes | UX-022, UX-030 | Failed department, user and code mutations retain context, explain failure and allow retry. Scope native controls first |
| CUCSUR-UX-027 | P1 · Profile saves | UX-033 | Rejected edits and avatar updates retain input. Verify saved values after reload and check native theme and specialty labels |
| CUCSUR-UX-028 | P1 · Error recovery | UX-035 | Broken links, offline starts and denied details offer a working role-safe exit or retry on both clients |
| CUCSUR-DS-029 | P1 · Contrast | UX-036 | Measure text, controls, errors, icons and spinners in both themes. Verify active font and critical contrast after token changes |
| CUCSUR-API-030 | P1 · Handoff events | UX-038 | Approve recipient matrix first. Test each transition, cancellation and displaced technician against authorized and unrelated recipients, including stale links |
| CUCSUR-MOB-031 | P1 · Native inbox | UX-032 | After 030, every role can discover relevant events, open authorized detail and recover from failed loads. Retest read/delete and delivery |
| CUCSUR-UX-032 | P2 · Navigation | UX-005, UX-006, UX-007, UX-008 | After 028, open service from empty state, restore safe return route, dismiss drawer by keyboard and remove dead help targets |
| CUCSUR-UX-033 | P2 · Queue meaning | UX-010, UX-011 | After 024, distinguish services from fault totals and separate specialty previews from assignments |
| CUCSUR-UX-034 | P2 · Submission feedback | UX-013, UX-014, UX-015, UX-016 | After 021 and DS-019, confirm destination, prevent duplicate uploads, explain invalid input and protect drafts. Test evidence access and permission denial |
| CUCSUR-UX-035 | P2 · List controls | UX-019 | After 025, operate narrow filters, pagination and archives by keyboard and touch |
| CUCSUR-UX-036 | P2 · Report comprehension | UX-020, UX-021, UX-039 | After 022 and 028, show Spanish type-specific details, attention, owner, next step and reasons. Test retry and keyboard evidence access |
| CUCSUR-UX-037 | P2 · Head decisions | UX-023, UX-024 | After 022 and 026, reset decision errors on dismissal, verify department context, badges, links and visible rejection reason |
| CUCSUR-UX-038 | P2 · Manager controls | UX-026, UX-027 | After 023, test accessible dialogs, failed loads, reopen validation and labeled priority changes with refreshed charts and terminal guards |
| CUCSUR-UX-039 | P2 · Technician work | UX-028, UX-029 | After 022, test work-log reset, validation and Spanish copy. Find reopened jobs and reasons with accurate active search |
| CUCSUR-WEB-040 | P2 · Exports and codes | UX-031 | Preserve date filters, explain export errors and make import and code actions discoverable |
| CUCSUR-WEB-041 | P2 · Web inbox | UX-034 | After 030, distinguish failure from empty and operate actions by touch and keyboard with visible retry |
| CUCSUR-DS-042 | P2 · Accessible structure | UX-037 | Check language, landmarks, skip navigation, focus return, dialog names, motion settings and native announcements across consumers |

### Order and pilot decision

1. **First implementation after review** — CUCSUR-UX-021. Keep the current API contract unless Product explicitly changes it. Verify blank and valid submissions on web first, then independently on each mobile OS. Use separate short branches per verifiable outcome. Next address 022 → 023 and 024. Start PROD-016 before WEB-017 and MOB-018.
2. **Before operational use** — require passing regression evidence for all in-scope P1 rows. This includes history (025), reliable writes (026–027), recovery and contrast (028–029), and delivery (030 → 031). Validate 030 with 041 so an unavailable inbox cannot masquerade as a quiet queue. Review access and event-recipient changes independently. An unverified native blocker stays open until tested or explicitly scoped out.
3. **Shared fixes** — schedule DS-019 and 042 before repeated form and dialog work. Retest sign-in and one consuming form per role. Prioritize 036 alongside 030 so recipients understand what to do. Raise any P2 that prevents independent completion.
4. **Reconsider the pilot** — QA reruns affected scenarios against the candidate revision, records each result and gap by OS, and links study outcomes. Product and the maintainer review residual risks and the separate [pilot gates](CUCSUR-AUDIT-011.md). Review of this report alone closes no defect.

**Scope and limitations.** The existing web-only boundary for codes, statistics and exports is acceptable for this assessment. Proposed deferrals include help links and secondary visual polish when a verified alternative exists. No new waiver is recorded. Product must decide password recovery and resend access, partial native B15/B16 exposure, and whether to hide unfinished statistics or fund completion. General Services defines manager actions, KPI sources and notification recipients with Product. Design owns the form pattern. Campus IT and the maintainer retain existing deployment and email decisions.

### Moderated study protocol

UX research recruits one representative per role per target for an initial exploratory round (12 sessions across web, Android and iOS). Report actual sample sizes, prior familiarity and any missing cells. Avoid population claims. Use a stable candidate, a moderator and a note taker. Allow 30 minutes per participant including five minutes for consent and setup, two ten-minute tasks and five minutes for debrief.

Prepare isolated synthetic accounts, one head leading two departments, a sample image, two pending faults in the second department (one duplicate), two eligible technicians, a service assigned to the first technician and separate newly assigned, resolved and reopened jobs. Reset between participants. Seed the second task independently so an earlier failure cannot block it. Confirm connectivity and accessible settings. Record build, OS, viewport, theme and anonymous session code. Keep personal details, credentials and raw recordings out of Git.

Read aloud in Spanish and obtain consent before starting.

> Estamos evaluando el sistema. Puedes detenerte cuando quieras. Usaremos datos ficticios y tomaremos notas anónimas. ¿Aceptas participar? Cuéntame qué esperas que ocurra mientras trabajas.

| Role | Task A and success | Task B and success |
| --- | --- | --- |
| Member | “Hay una fuga en el aula de prueba. Repórtala con la foto disponible.” One fault exists with the image and correct location | “Necesitas sillas para un evento. Solicítalas y averigua quién debe actuar ahora.” One service exists and the participant identifies the next owner |
| Head | “Encuentra la falla del segundo departamento y autoriza su atención.” Correct department and fault approved once | “La otra solicitud de falla está duplicada. Explica tu decisión a quien la envió.” Correct fault rejected with a comprehensible reason |
| Manager | “El técnico inicial ya no puede atender el servicio. Deja el trabajo a cargo del sustituto.” Correct replacement owns the job | “La reparación marcada como resuelta sigue incompleta. Pide que se retome.” Reopened with actionable reason |
| Technician | “Encuentra tu nueva asignación y deja constancia de que empezaste.” Correct assigned job started with a work log | “Averigua por qué regresó este trabajo y registra la reparación terminada.” Reason understood and correct job resolved |

Start timing after reading each task. Stop at verified outcome, withdrawal or ten minutes. Use “¿Qué esperabas que ocurriera?” before offering help. Log the first hint as assistance. Stop immediately on unexpected data exposure or unsafe actions. Ask “¿Qué tan difícil fue?” (1 easy to 5 difficult) after each task and “¿Qué tan satisfecho quedaste?” (1 low to 5 high) at the end.

Record one row per attempt with session code, role, target, task, elapsed seconds, independent/assisted/failed/abandoned outcome, errors, help requests, ratings and linked finding IDs. Report independent successes over attempts by task and target with assisted counts separate. Investigate any wrong-record action or blocked journey before recommending launch. Assign follow-ups and rerun affected tasks after fixes.
