# CUCSUR-SEC-002 · API authorization matrix

**Status** Active. A01, A03, A04, A05, A08, A09 and A15 are integrated into `main`. A16 HTTP/E2E permission coverage is verified locally on `fix/cucsur-sec-002-a16-permission-e2e` (from `f0a956a`) pending commit/review/merge. Both A09 residual follow-ups are closed and verified locally on `fix/cucsur-sec-002-a09-push-residuals` (from `6dac116`). See the [latest A05 review](../audits/CUCSUR-SEC-002-A05.md#independent-review-of-the-timing-follow-up) and [baseline audit](../audits/CUCSUR-AUDIT-011.md#findings-and-remediation-backlog).

## A01 · Invitation administration

**Suggested owner** API/auth. **Affected surface** API administration and the manager web invitation screens. **Branch** `codex/cucsur-sec-002-invitation-access`, based on `926b448` with the existing uncommitted pilot baseline.

An authenticated active manager can create, list, view, edit and delete role invitations and read invitation statistics. The controller checks the manager role in the session and confirms the current role and active status against the account record. An anonymous request receives 401. A member, technician, department head, deactivated manager or demoted manager with an existing session receives 403. Denials disclose no invitation records and do not change stored invitations.

Head invitations require a department and have one permitted use on creation and update. Technician invitations are department-independent. A concurrent edit that changes the role or department observed by another edit returns a conflict. Applicants can still validate a supplied invitation from the registration screen. Private department enrollment and public onboarding remain separate. Mailbox verification and atomic redemption belong to CUCSUR-AUTH-009.

### Evidence

| Check | Result |
| --- | --- |
| `pnpm test --force` | 47 unit tests in eight suites passed. |
| `pnpm --filter reportes-backend exec prisma migrate deploy` | All 17 existing migrations applied to fresh PostgreSQL 16 with a loopback-only port and temporary storage. |
| `pnpm test:e2e` | API build and eight HTTP scenarios passed, nine tests including the parent. The added cases cover all six administration routes for anonymous, non-manager and previously authorized manager sessions, unchanged invitation state after denial, successful manager operations, head invitation rules and unauthenticated applicant validation. The existing redemption and report tests also passed. |
| `git -c core.whitespace=cr-at-eol diff --check` | Passed. |

The next session reviewed the controller boundary, live account check and invitation editing rules. It reran all eight HTTP scenarios with fresh PostgreSQL before changing A03. All passed. Maintainer review and browser verification remain pending.

## A03 · Managed evidence

**Suggested owner** API/storage, web and mobile. **Branch** `codex/cucsur-sec-002-evidence-access`, based on `926b448` with the uncommitted pilot baseline and A01. See the [storage decision](../adr/002-private-report-evidence.md).

The API stages bounded, decoded images for the authenticated uploader and returns IDs. A report claims those IDs once in the same database transaction as its initial history. Anonymous and unrelated requests cannot download media. A technician who loses an assignment also loses access to that report's evidence, unless they created the report. The report-detail specialty policy remains part of A04. Scheduled cleanup removes expired unattached records and preserves attached evidence.

| Check | Result |
| --- | --- |
| `pnpm --filter reportes-backend add --offline --ignore-scripts --save-exact sharp@0.34.5` | Offline package metadata unavailable. The lockfile already contained this version. Added the exact version to the API importer and manifest. |
| `pnpm install --offline --frozen-lockfile --ignore-scripts`, then `pnpm install --frozen-lockfile --ignore-scripts` | Offline mirror lacked policy metadata. Registry-backed frozen install passed the supply-chain checks with scripts disabled. |
| `pnpm --filter reportes-backend exec prisma generate`, `pnpm --filter reportes-backend exec prisma migrate deploy` | Client generation passed. Applied the new evidence migration after the 17 baseline migrations against disposable PostgreSQL 16. |
| `pnpm test --force` | 47 unit tests passed. |
| `pnpm test:e2e` | The first build found a Prisma byte-type mismatch and the rerun passed after using an owned `Uint8Array`. Nine HTTP scenarios passed, ten tests including the parent. The new scenario covers invalid image input, foreign and expired uploads, rollback, concurrent attachment, binary response and cache headers, role-scoped access, reassignment, expiry cleanup and retention on closed and cancelled reports. |
| `pnpm --filter reportes-web build` | Client and server bundles compiled and Nuxt exited 0. Nitro emitted the baseline Windows symlink `EPERM` warnings. |
| `node apps/web/.output/server/index.mjs` on loopback with an ephemeral port | The login smoke returned the baseline HTTP 500 because `hookable` could not be resolved. This environment cannot verify the built web artifact's evidence flow. |
| `EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 pnpm --filter reportes-mobile exec expo export --platform android --max-workers 2 --output-dir dist` | Final Android export passed. Restored the generated declaration's original line endings. |
| `pnpm --filter reportes-mobile exec tsc --noEmit` | The same six baseline diagnostics persist for CSS declarations, React Native refs and `NamedStyles`. |
| `git -c core.whitespace=cr-at-eol diff --check`, `node --check apps/api/test/pilot.e2e.cjs` | Passed. |

The disposable database was removed after verification. The old disk files were preserved and the public static route was removed. A coordinated API/client release is required for the managed upload contract. Browser and device evidence flows and a backup restore remain open.

## A04 · Report visibility

**Suggested owner** API/reports and product. **Branch** `codex/cucsur-sec-002-report-scope`, on `926b448` with the uncommitted pilot baseline and earlier slices.

Preserve the existing technician queue for approved, unassigned matching faults. Use a minimum-data preview in list and detail, with no evidence, description, author identity, history or work logs. Confirmed the existing queue from the [report-statistics notes](../../apps/api/notes/role-awake-report-stats.md) and the current list and client behavior. Apply a single role policy across list, totals, detail and evidence authorization. Evidence uses the full-access part of that policy. Member views are own-only, head views span every headed department, manager views follow the optional department filter and technician views include authored and currently assigned reports. The queue preview does not change assignment rights.

| Check | Result |
| --- | --- |
| `pnpm --filter reportes-backend exec prisma migrate deploy` | Applied all 18 existing migrations to fresh, disposable PostgreSQL 16. A04 added no migration. |
| `pnpm test --force` | 47 unit tests passed across eight suites. |
| `pnpm test:e2e` | API build and ten HTTP scenarios passed, eleven tests including the parent. The new scenario proves member ownership, multi-department head scope, manager filters, allowed and denied specialty states and types, preview redaction, blocked author filtering, and access loss after reassignment. The A03 evidence scenario passed as well. |
| Vue SFC compiler through `vue/compiler-sfc` | Compiled the changed report detail and head index scripts and templates. Browser rendering remains unverified. |
| `EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 pnpm --filter reportes-mobile exec expo export --platform android --max-workers 2 --output-dir dist` | Android export passed. |
| `pnpm --filter reportes-mobile exec tsc --noEmit` | Reproduced the same six baseline errors. See [mobile remediation](README.md#mobile-type-check). |
| `git -c core.whitespace=cr-at-eol diff --check`, `node --check apps/api/test/pilot.e2e.cjs` | Passed. |

The disposable database was removed. The test run logged a PostgreSQL client warning about concurrent queries on one client. Independent review, full browser and device journeys, and the separate current-session work in A05 remain pending.

## A05 · Current authorization

**Suggested owner** API/auth and notifications. **Branch** `codex/cucsur-sec-002-report-scope`, on `926b448` with the uncommitted pilot baseline and earlier slices. See the [A05 audit report](../audits/CUCSUR-SEC-002-A05.md).

`AuthGuard` now revalidates the account in PostgreSQL on every protected HTTP request, rejecting deleted users with `401` and deactivated accounts with `403`, and hydrating `request.user` from current database state (`role`, `departmentId`). `NotificationsGateway` now fails closed when `JWT_SECRET` is missing, verifies current account status and scope on connection, and revalidates/resynchronizes socket room memberships on every `notifyUser`, `notifyDepartment`, `notifyRole`, and `broadcast` delivery. `NotificationsService.sendPushToUser` filters subscriptions to active users. Public registration, invitation validation, and A04 specialty previews are preserved.

| Check | Result |
| --- | --- |
| A04 independent rerun (`prisma migrate deploy`, `pnpm test --force`, `pnpm test:e2e`) | 18 migrations applied, 47 unit tests passed, 10 HTTP scenarios passed (11 tests including parent). No blocking A04 regression found. |
| A05 `pnpm test --force` | 47 unit tests passed across eight suites. |
| A05 `pnpm test:e2e` | API build and 12 scenarios passed (13 tests including parent), including live HTTP and Socket.IO checks after deactivation, demotion, and department transfer. |
| `node --check apps/api/test/pilot.e2e.cjs`, `git -c core.whitespace=cr-at-eol diff --check` | Passed. |

The disposable PostgreSQL container was removed. Client logout handling for `403` vs `401`, Socket.IO CORS/bootstrap (A14), staff role hierarchy (A08), and notification producers/push egress (A09) remain open.

## Remaining slices

| Finding | Suggested owner | Acceptance |
| --- | --- | --- |
| A08 · Staff administration | API/accounts and product | Merged into `main` (`0c6e770`, PR #1). Restricted `GET /users/technician/list` to `MANAGER` with minimized fields, restricted `DEPARTMENT_HEAD` mutations to `MEMBER` in headed departments, and blocked self-deactivation/self-role changes (including via `update`). Unit tests: 57/57 passed. |
| A09 · Notifications | API/notifications and infrastructure | Merged into `main` (`1a4ae1d`, PR #2): removed public `POST /notifications`, enforced required `userId` in `findAll`, and added HTTPS-only/private-IP/IPv6/IPv4-mapped/userinfo SSRF checks on `subscribe` and `sendSinglePush`. Unit tests: 59/59 passed. **Residual follow-ups closed locally** on `fix/cucsur-sec-002-a09-push-residuals` (from `6dac116`) in `apps/api/src/modules/notifications/notifications.service.ts` with unit tests in `notifications.service.spec.ts`: (1) `subscribe()` checks `findUnique({ where: { endpoint } })`, throws `409 ConflictException` on cross-user collision, and `upsert.update` no longer overwrites `userId`; (2) `sendSinglePush()` resolves DNS once via `dns.lookup(host, { all: true, verbatim: true })`, rejects disallowed addresses via shared `isDisallowedIp()`, and passes an `https.Agent` with a pinned `lookup` to `webPush.sendNotification()`. `pnpm --filter reportes-backend test` (9/9 suites, 61/61 passed) and `build` (exit 0). |
| A15 · Spreadsheets | API/reporting | Merged into `main` (`bcf6ab4`, PR #3/#4): bounded `exportToExcel` to `MAX_EXPORT_ROWS = 5000` and neutralized formula injection on user-controlled text cells. Unit tests: 59/59 passed. |
| A16 · Permission coverage | QA and API | **Verified locally** on `fix/cucsur-sec-002-a16-permission-e2e` (from `main` at `f0a956a`), pending commit/merge. Added HTTP/E2E coverage in `apps/api/test/pilot.e2e.cjs` (no app code changed): **A08** (`/api/users/technician/list` MANAGER-only 200 with minimal fields, 403 for others; `DEPARTMENT_HEAD` scope 200 own-dept `MEMBER`, 403 outside/other roles; MANAGER self-demotion/self-deactivation blocked: `PATCH /edit/role` 403, `PATCH /deactivate` 403, `PATCH /edit` with `role` 400, `PATCH /edit` with `isActive: false` 403), **A09** (`POST /api/notifications` removed 404; unsafe Web Push endpoints rejected 400 on `POST /api/notifications/subscribe`), and **A15** (`GET /api/reports/export` MANAGER-only 403 for `MEMBER`/`TECHNICIAN`/`DEPARTMENT_HEAD`; formula injection neutralized in `.xlsx` cells). Disposable PostgreSQL 16 (`postgres:16-alpine`): 18/18 migrations applied; `pnpm --filter reportes-backend test:e2e` passed 16/16 (0 failed). Browser and device journeys remain in `CUCSUR-E2E-005` and `CUCSUR-MOB-006`. |
