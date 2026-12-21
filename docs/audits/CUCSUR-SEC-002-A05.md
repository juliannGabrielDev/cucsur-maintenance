# CUCSUR-SEC-002 · A05 current session authorization

**Status** Approved by independent review (`cucsur-reviewer`, zero blocking findings) and ready for integration. Browser/device verification and remote publication remain pending.

## Revision and working tree

- Working directory: `C:\DEV\cucsur-maintenance`
- Branch: `codex/cucsur-sec-002-report-scope`
- HEAD: `926b44836e95e4cb9fba1c842cee650596f1c82c` (`926b448`)
- Baseline state: dirty working tree containing the uncommitted pilot baseline, [CUCSUR-AUDIT-011](CUCSUR-AUDIT-011.md), A01, A03, and A04. All existing tracked and untracked changes were preserved.
- Mobile TypeScript diagnostics remain out of scope (tracked in `CUCSUR-MOB-006`). No mobile files were modified.

## A04 independent review

Before implementing A05, A04 was reviewed via code inspection and runtime rerun against a fresh disposable PostgreSQL 16 container (`cucsur-sec-002-a05-pg`, loopback port `5784`, `--tmpfs`, removed after verification).

- **Runtime verification (passed):** Applied all 18 migrations (`prisma migrate deploy`), ran `pnpm test --force` (47/47 unit tests in 8 suites), and reran `pnpm test:e2e` (10 HTTP scenarios, 11 tests including parent). Verified member ownership, multi-department head access, technician specialty queue previews (`queuePreview: true` with redacted `description`, `createdBy`, `createdById`, `assignedTo`, `assignedToId`, `evidenceUrls`, `statusHistory`, and `workLogs`), blocked author/search filters, and immediate loss of access after reassignment.
- **No blocking A04 regression found.** Safe to proceed with A05.
- **Non-blocking code-inspection observations (fixed in follow-up):**
  1. In [reports.service.ts](../../apps/api/src/modules/reports/reports.service.ts#L333-L338), the manager branch of `getReportStats` now scopes `pendingApproval` with `scopeWhere` so `departmentId` filtering applies consistently (verified by E2E assertions for `outside` = 0 and `first` = 1).
  2. In [reports.service.ts](../../apps/api/src/modules/reports/reports.service.ts#L684-L796) and [report-visibility.ts](../../apps/api/src/modules/reports/report-visibility.ts#L37-L56), `findOne` now runs a minimal preview query first and returns `specialtyQueuePreview(baseReport)` immediately without fetching `description`, `evidence`, `createdBy`, `assignedTo`, `statusHistory`, or `workLogs` from PostgreSQL for queue previews.

## A05 changes

### 1. Live HTTP authorization (`AuthGuard`)

File: [auth.guard.ts](../../apps/api/src/common/guards/auth.guard.ts)

- Injected `PrismaService` (provided globally by `PrismaModule`).
- After verifying the JWT signature and expiry and validating that `payload.id` is a non-empty string, `AuthGuard` queries `prisma.user.findUnique` for `{ id, email, name, role, isActive, departmentId }`.
- Missing/deleted accounts fail closed with `401 Unauthorized`.
- Deactivated accounts (`!account.isActive`) fail closed with `403 Forbidden` (consistent with the existing A01 invitation test, `AccessCodeAdminGuard`, and `UploadService`).
- Hydrates `request.user` from the current database record instead of stale JWT claims, so `RolesGuard`, `AccessCodeAdminGuard`, and every downstream service automatically enforce the current role and department on all 7 protected controllers (`access-codes`, `departments`, `notifications`, `reports`, `sla`, `upload`, `users`).
- Preserves `@Public()` routes (`departments/public/list`) and unauthenticated `AuthController` routes (`login`, `register`, `validate-code`).

### 2. Live Socket.IO authorization and delivery (`NotificationsGateway` and `NotificationsService`)

Files:
- [notifications.gateway.ts](../../apps/api/src/modules/notifications/notifications.gateway.ts)
- [notifications.service.ts](../../apps/api/src/modules/notifications/notifications.service.ts)

- Removed the hardcoded fallback JWT secret in `NotificationsGateway`; missing `JWT_SECRET` now throws at construction time (fail-closed, aligned with `AuthGuard`).
- On `handleConnection`, `NotificationsGateway` verifies the JWT, loads the current database account (`isActive`, `role`, `departmentId`, `headedDepartments`), disconnects inactive/deleted users immediately (`client.disconnect(true)`), and joins `user:*`, `role:*`, and `dept:*` rooms strictly from current database state.
- On delivery (`notifyUser`, `notifyDepartment`, `notifyRole`, `broadcast`), `NotificationsGateway` fetches candidate sockets in the target room, performs a single batched `prisma.user.findMany` lookup, disconnects inactive/deleted users, synchronizes changed room memberships (leaving stale `role:*` / `dept:*` rooms and joining current ones), and emits only to sockets that satisfy the current predicate.
- In `NotificationsService.create`, awaited `this.gateway.notifyUser(userId, notification)`.
- In `NotificationsService.notifyRole` and `notifyDepartment`, guarded fire-and-forget calls with non-fatal error logging.
- In `NotificationsService.sendPushToUser`, filtered `pushSubscription.findMany` by `user: { isActive: true }` so deactivated accounts do not receive Web Push deliveries.

### 3. E2E regression coverage

File: [pilot.e2e.cjs](../../apps/api/test/pilot.e2e.cjs)

Added two scenarios using synthetic fixtures, disposable PostgreSQL 16, and `socket.io-client` resolved from `apps/web` (no manifest or lockfile changes):
1. `existing HTTP sessions enforce current account status, role and department`
2. `existing Socket.IO sessions enforce current account status, role and department`

## Expected vs. observed permission matrix

| Scenario (existing session opened before mutation) | Channel | Expected | Observed | Verification |
| --- | --- | --- | --- | --- |
| Active manager accessing departments, users, reports, stats | HTTP | 200 | 200 | Runtime (E2E) |
| Active technician viewing matching approved unassigned fault | HTTP | 200 (`queuePreview: true`) | 200 (`queuePreview: true`) | Runtime (E2E) |
| Active department head viewing headed department | HTTP | 200 | 200 | Runtime (E2E) |
| Deactivated manager calling `/users/me`, `/reports/list`, `/departments/list`, `/notifications`, `/access-codes/list` | HTTP | 403 | 403 | Runtime (E2E) |
| Demoted manager (to `MEMBER`) calling `/departments/list`, `/access-codes/list`, `/users/list`, `/reports/export`, `/reports/:id/view` | HTTP | 403 | 403 | Runtime (E2E) |
| Demoted manager (to `MEMBER`) calling `/reports/list` | HTTP | 200 with own reports only (`total: 0`) | 200 (`meta.total === 0`) | Runtime (E2E) |
| Demoted technician (to `MEMBER`) viewing previously previewable fault or calling `/start` | HTTP | 403 | 403 | Runtime (E2E) |
| Demoted and transferred department head viewing old department or report | HTTP | 403 | 403 | Runtime (E2E) |
| Transferred member creating fault specifying old `departmentId` | HTTP | 403 | 403 | Runtime (E2E) |
| Transferred member creating fault without `departmentId` | HTTP | 201 bound to new department | 201 (`departmentId === deptB.id`) | Runtime (E2E) |
| Deleted user calling `/users/me` | HTTP | 401 | 401 | Runtime (E2E) |
| Public registration and invitation validation (`/auth/register`, `/auth/validate-code`, `/departments/public/list`) | HTTP | Preserved (200/201) | 200/201 | Runtime (E2E) |
| Active manager receiving `role:MANAGER` event | Socket.IO | Received | Received | Runtime (E2E) |
| Active head receiving `dept:deptA` event | Socket.IO | Received | Received | Runtime (E2E) |
| Deactivated manager open socket receiving `notification` or `role:MANAGER` | Socket.IO | Disconnected, 0 events | Disconnected, 0 events | Runtime (E2E) |
| Demoted manager open socket receiving `role:MANAGER` | Socket.IO | 0 events | 0 events | Runtime (E2E) |
| Transferred head open socket receiving `dept:deptA` | Socket.IO | 0 events | 0 events | Runtime (E2E) |
| Fresh Socket.IO connection with deactivated user's old token | Socket.IO | Disconnected, 0 events | Disconnected, 0 events | Runtime (E2E) |
| Web Push query excludes deactivated users (`user: { isActive: true }`) | Push | Filtered out | Implemented in query | Code inspection |
| Missing `JWT_SECRET` fails closed in `NotificationsGateway` | Socket.IO | Throws on startup | Throws in constructor | Code inspection |

## Exact commands and results

Environment: Windows, PowerShell 5.1, Node 26.13.1, pnpm 12.29.0, Turbo 2.11.17, disposable Docker image `postgres:16-alpine` (loopback `127.0.0.1:5784`, `--tmpfs`, removed after verification).

1. **A04 baseline rerun:**
   ```powershell
   $env:DATABASE_URL='postgresql://postgres:disposable@127.0.0.1:5784/cucsur_test'
   $env:JWT_SECRET='disposable-a05-test-secret-key-0123456789'
   pnpm --filter reportes-backend exec prisma migrate deploy
   pnpm test --force
   pnpm test:e2e
   ```
   - `prisma migrate deploy`: all 18 migrations applied cleanly.
   - `pnpm test --force`: 8 suites, 47/47 unit tests passed.
   - `pnpm test:e2e`: API build + 10 HTTP scenarios (11 tests including parent) passed.

2. **A05 verification run:**
   ```powershell
   $env:DATABASE_URL='postgresql://postgres:disposable@127.0.0.1:5784/cucsur_test'
   $env:JWT_SECRET='disposable-a05-test-secret-key-0123456789'
   pnpm test --force
   pnpm test:e2e
   node --check apps/api/test/pilot.e2e.cjs
   git -c core.whitespace=cr-at-eol diff --check
   ```
   - `pnpm test --force`: 8 suites, 47/47 unit tests passed.
   - `pnpm test:e2e`: API build + 12 scenarios (13 tests including parent) passed, including both new A05 HTTP and Socket.IO scenarios.
   - `node --check apps/api/test/pilot.e2e.cjs`: exited 0.
   - `git -c core.whitespace=cr-at-eol diff --check`: exited 0 (CRLF warnings only on pre-existing baseline files).

3. **Container cleanup:**
   - `docker stop --time 5 cucsur-sec-002-a05-pg` stopped and removed the container.

## Remaining risks and follow-ups

- **HTTP status convention on deactivated accounts:** `AuthGuard` returns `403` for inactive accounts to match A01, `AccessCodeAdminGuard`, and `UploadService`. If clients (web/mobile) only auto-logout on `401`, confirm client logout behavior in `CUCSUR-E2E-005` / `CUCSUR-MOB-006` (related to A13).
- **Socket.IO CORS and production bootstrap:** `NotificationsGateway` still uses `cors: { origin: true, credentials: true }`, and the E2E suite bypasses `main.ts` bootstrap, TLS, and reverse proxy. Covered under A14.
- **Socket.IO multi-instance adapter:** In-memory `fetchSockets()` checks sockets on the current node. If multiple API replicas are deployed later, configure a Socket.IO Redis adapter.
- **Users and notifications authorization scope:** A08 (staff management role hierarchy and technician directory exposure) and A09 (trusted notification producers, subscription ownership, outbound egress policy) remain open.
- **Unauthenticated scaffold module:** `StatsController` (`apps/api/src/modules/stats/stats.controller.ts`) is an unused Nest scaffold returning static strings with no database access. Remove or guard it in cleanup.
- **A04 minor follow-up:** Resolved in this working tree (scoped `pendingApproval` by `scopeWhere` and split `findOne` so queue previews do not query restricted relations).

## Independent review

**Disposition** Changes requested before integration. The current dirty tree on `codex/cucsur-sec-002-report-scope` at `926b448` passed an independent rerun of all 18 migrations, `pnpm test --force` (47 unit tests), `pnpm test:e2e` (12 scenarios, 13 tests including the parent), `node --check apps/api/test/pilot.e2e.cjs`, and `git -c core.whitespace=cr-at-eol diff --check`. Verification used the disposable PostgreSQL 16 container `cucsur-sec-002-a05-review-pg` with loopback-only binding and temporary storage. The container was removed after the run. The findings below come from source inspection. The existing suite does not exercise these outcomes.

| Priority | Finding | Acceptance before integration |
| --- | --- | --- |
| P1 | Socket authentication verifies JWT expiry during connection. The delivery loop subsequently checks the current account and room scope without a session expiry check. A connection can continue receiving private events after its signed session expires. [Connection check](../../apps/api/src/modules/notifications/notifications.gateway.ts#L54) · [Delivery check](../../apps/api/src/modules/notifications/notifications.gateway.ts#L248) · [JWT expiry specification](https://www.rfc-editor.org/rfc/rfc7519.html#section-4.1.4). | Use a bounded, valid session lifetime for open sockets. Test that a connected session stops receiving protected events at expiry while an unexpired control still receives them. |
| P2 | Role and department delivery fetches candidates from the destination room before refreshing membership. After a role change or transfer, the first authorized event for the new destination can be missed because the open socket has not yet joined that room. The current suite checks old-room denial and unchanged controls. [Candidate selection](../../apps/api/src/modules/notifications/notifications.gateway.ts#L248) · [Existing assertions](../../apps/api/test/pilot.e2e.cjs#L1001) · [Socket.IO rooms](https://socket.io/docs/v4/rooms/). | Test a role change and a department transfer on open connections. Verify the first eligible event reaches the new audience, the previous audience remains blocked, and unrelated controls receive nothing. |

Close these two A05 cases first. Then take A08 to define and enforce the staff role hierarchy and minimize the technician directory. Leave notification producers and outbound delivery failure semantics with A09.

## Review follow-up

**Status** Ready for independent review. Both Socket.IO findings from the independent review are fixed and verified against a fresh disposable PostgreSQL 16 container (`cucsur-a05-followup-pg`, loopback port `26450`, `--tmpfs`, removed after verification). A08 remains pending for a separate session.

### Finding 1 (P1) · Session expiry on open Socket.IO connections

- **Change:** In [notifications.gateway.ts](../../apps/api/src/modules/notifications/notifications.gateway.ts), `handleConnection` now requires a numeric `exp` claim, rejects already-expired tokens immediately, and stores `expiresAtMs = payload.exp * 1000` on `client.data.expiresAtMs`. Before querying accounts or emitting, `emitToAuthorizedSockets` checks `typeof expiresAtMs !== 'number' || Date.now() >= expiresAtMs` and disconnects expired sockets (`socket.disconnect(true)`).
- **Regression test:** In [pilot.e2e.cjs](../../apps/api/test/pilot.e2e.cjs), the Socket.IO scenario signs a short-lived HS256 token (`2s` expiry) with `jose`, connects both the expiring socket and an unexpired active `MANAGER` control, asserts delivery of `before-expiry` to both, waits past expiry (`2300ms`), emits `after-expiry-user` and `after-expiry-role`, and asserts the expired socket is disconnected and receives neither event while the unexpired control receives `after-expiry-role`.
- **Expected vs. observed:**
  - Before expiry: both sockets receive `before-expiry` → observed: both received.
  - After expiry: expired socket disconnected with 0 post-expiry events; unexpired control receives `after-expiry-role` → observed: passed.

### Finding 2 (P2) · First eligible delivery after role change or department transfer

- **Change:** In [notifications.gateway.ts](../../apps/api/src/modules/notifications/notifications.gateway.ts), `emitToAuthorizedSockets` now fetches all currently connected sockets via `this.server.fetchSockets()` instead of pre-filtering by the destination room. It performs one batched `prisma.user.findMany` lookup, disconnects expired/inactive/deleted sockets, calls `syncSocketMembership(socket, account)` to leave stale rooms and join current rooms, and emits only when `predicate(account)` matches the current database state.
- **Regression tests:** In [pilot.e2e.cjs](../../apps/api/test/pilot.e2e.cjs), two separate sub-cases run on open sockets without reconnecting and without sending any prior event to the old room:
  1. **Role change (`MEMBER` → `TECHNICIAN`):** First event goes directly to `TECHNICIAN`; `roleMover` and `TECHNICIAN` control receive it, `MEMBER` control does not. Subsequent event to `MEMBER` reaches only the `MEMBER` control, not `roleMover`.
  2. **Department transfer (`deptA` → `deptB`):** First event goes directly to `deptB`; `deptMover` and `deptB` control receive it, `deptA` and unrelated `deptC` controls do not. Subsequent event to `deptA` reaches only the `deptA` control, not `deptMover` or `deptC`.
- **Expected vs. observed:** Both role change and department transfer delivered the first eligible event to the newly authorized socket and denied the old scope and unrelated controls → observed: passed.

### Commands and results

```powershell
# Disposable PostgreSQL 16 container on loopback port 26450 (--tmpfs, --rm)
pnpm --filter reportes-backend exec prisma migrate deploy
pnpm test --force
pnpm test:e2e
git -c core.whitespace=cr-at-eol diff --check
```

- `prisma migrate deploy`: 18 migrations applied cleanly.
- `pnpm test --force`: 8 suites, 47/47 unit tests passed.
- `pnpm test:e2e`: API build + 12 scenarios passed (13 tests including parent).
- `git -c core.whitespace=cr-at-eol diff --check`: exited 0 (CRLF warnings only on pre-existing baseline files).
- Container cleanup: `docker stop --timeout 5 cucsur-a05-followup-pg` succeeded.

### Remaining gaps

- Single-node `fetchSockets()` revalidation covers connected sockets on the current API instance; multi-replica deployments will require a Socket.IO adapter (e.g., Redis).
- Socket.IO CORS (`origin: true, credentials: true`) and production bootstrap/TLS remain tracked in A14.
- Client logout behavior for `403` vs `401` on deactivated accounts remains to be confirmed in `CUCSUR-E2E-005` / `CUCSUR-MOB-006`.
- A08 (staff role hierarchy and technician directory minimization) and A09 (trusted notification producers and outbound push policy) remain open.

## Independent review of the follow-up

**Disposition** Changes requested before integration. The rerun confirmed first delivery to the new role and department and rejection when the session has already expired before delivery starts. Two timing cases remain uncovered by the current tests.

| Priority | Source-inspection finding | Regression acceptance |
| --- | --- | --- |
| P1 | Expiry is checked before the asynchronous account lookup and room synchronization. The timestamp can pass while these operations are pending, and the event can still be emitted using the earlier check. [Expiry check](../../apps/api/src/modules/notifications/notifications.gateway.ts#L267) · [Emit](../../apps/api/src/modules/notifications/notifications.gateway.ts#L299). | Control the test clock and hold delivery at an asynchronous boundary. Advance through expiry before the send and assert no protected event is sent to the elapsed session. Verify delivery to a valid control. |
| P2 | Global delivery includes sockets while the connection handler is still validating them. Missing `expiresAtMs` can mean initialization is in progress. Delivery currently disconnects such sockets, which can interrupt valid logins during concurrent notifications. [Connection initialization](../../apps/api/src/modules/notifications/notifications.gateway.ts#L68) · [Candidate scan](../../apps/api/src/modules/notifications/notifications.gateway.ts#L264) · [Socket.IO reconnect behavior](https://socket.io/docs/v4/client-socket-instance/#disconnect). | Hold a valid connection during authorization and send a concurrent notification. Confirm the pending connection receives no protected event, completes authorization without disconnection, and receives a subsequent eligible event. |

Independently applied all 18 migrations with `pnpm --filter reportes-backend exec prisma migrate deploy` to fresh PostgreSQL 16 in `cucsur-sec-002-a05-final-review-pg` on loopback with temporary storage. `pnpm test --force` passed 47 unit tests. `pnpm test:e2e` passed 12 scenarios, or 13 tests including the parent, with the existing PostgreSQL client warning. `node --check apps/api/test/pilot.e2e.cjs` and `git -c core.whitespace=cr-at-eol diff --check` passed. The container was removed and its absence verified. The two timing findings are based on code inspection.

Keep A08 pending until these timing cases are covered.

## Timing follow-up

**Status** Ready for independent review. Both remaining Socket.IO timing cases from the independent review of the follow-up are fixed, reviewed by `cucsur-security`, and verified with deterministic Jest regression tests. `A08` remains pending for a separate session.

### Changes

File: [notifications.gateway.ts](../../apps/api/src/modules/notifications/notifications.gateway.ts)

1. **P1 (Expiry while delivery is in progress):**
   - `handleConnection` now re-checks `Date.now() >= expiresAtMs` after `await this.loadCurrentAccount(payload.id)` before finalizing authentication.
   - `emitToAuthorizedSockets` now re-checks `typeof expiresAtMs !== 'number' || Date.now() >= expiresAtMs` after both `await this.loadCurrentAccounts(userIds)` and `await this.syncSocketMembership(socket, account)`, immediately before `socket.emit(event, data)`. Expired sockets are disconnected (`socket.disconnect(true)`) without emitting.
2. **P2 (Concurrent delivery while connection authorization is pending):**
   - `handleConnection` sets `client.data.authState = 'pending'` synchronously before the first `await`, sets `'rejected'` before disconnecting on every failure/catch path, and sets `'authenticated'` only after `syncSocketMembership` succeeds.
   - `emitToAuthorizedSockets` skips sockets with `socket.data?.authState === 'pending'` without disconnecting or emitting to them. Non-pending sockets with missing/invalid `expiresAtMs` continue to fail closed (`disconnect(true)` + skip).

### Deterministic regression tests

File: [notifications.gateway.spec.ts](../../apps/api/src/modules/notifications/notifications.gateway.spec.ts)

- **P1:** Pauses `prisma.user.findMany` with a deferred Promise, advances controlled `Date.now()` past the expiring socket's `expiresAtMs`, resolves the lookup, and asserts the expiring socket is disconnected with no emit while the valid control receives the event.
- **P2:** Pauses `handleConnection` inside `prisma.user.findUnique` with a deferred Promise (`authState === 'pending'`), triggers a concurrent `notifyRole`, asserts no emit and no disconnect during pending auth, resolves `handleConnection` (`authState === 'authenticated'`), and asserts a subsequent eligible `notifyRole` reaches the socket.
- **Fail-closed edge case:** Asserts a malformed socket missing `authState` and `expiresAtMs` is disconnected and receives no event during `broadcast`.

### Verification commands and results

- `pnpm test --force`: 9 suites passed, 50/50 unit tests passed (including all 3 new tests in `notifications.gateway.spec.ts`).
- `git -c core.whitespace=cr-at-eol diff --check`: exited 0 (CRLF warnings only on pre-existing baseline files).
- **Skipped/not re-run:** E2E (`pnpm test:e2e`) against disposable PostgreSQL 16 was not re-run in this turn because only `notifications.gateway.ts` and a new unit test spec were changed.

### Subagent delegation record

- `cucsur-api` (`f6155a67-cdf7-4af7-8f42-fbb580158b56`): Read-only analysis and exact patch specification for `notifications.gateway.ts` (subagent environment lacks file-write/shell tools; coordinator applied the edit directly).
- `cucsur-qa` (`3e943140-d1fc-4a40-8784-d9bc5f7eb962`): Designed the complete Jest regression test suite for `notifications.gateway.spec.ts` (subagent environment lacks file-write/shell tools; coordinator wrote the file and executed `pnpm test --force`).
- `cucsur-security` (`da509cf9-b5aa-48d5-8e90-dbfda1cb1da7`): Independent read-only security review of `notifications.gateway.ts`; returned verdict **`Satisfied`** with one non-blocking note (`handleConnection` does not re-check expiry after `syncSocketMembership`, already mitigated on delivery).

## Independent review of the timing follow-up

**Disposition** **Approved** for A05 closure (pending maintainer integration; browser/device verification and A14 items remain tracked separately). Do not start A08 inside this review session.

### Review scope and findings

- `cucsur-reviewer` (`7634efd4-9506-439c-be10-f74c03afe7be`) performed a strictly read-only inspection of [notifications.gateway.ts](../../apps/api/src/modules/notifications/notifications.gateway.ts) and [notifications.gateway.spec.ts](../../apps/api/src/modules/notifications/notifications.gateway.spec.ts) (no terminal access in subagent environment; primary coordinator executed all verification commands).
- **Critical / High (Blocking):** None.
- **Medium:** None.
- **Low / Non-blocking:** In [notifications.gateway.ts](../../apps/api/src/modules/notifications/notifications.gateway.ts#L101-L102), `handleConnection` does not re-check `Date.now() >= expiresAtMs` after `await this.syncSocketMembership(client, account)` before setting `client.data.authState = 'authenticated'`. Negligible impact because `emitToAuthorizedSockets` re-checks `expiresAtMs` immediately before `socket.emit` (lines 316–320).

### Timing verification

1. **P1 (expiry during delivery):** Confirmed `handleConnection` re-checks expiry after `loadCurrentAccount` (lines 94–98), and `emitToAuthorizedSockets` re-checks `typeof expiresAtMs !== 'number' || Date.now() >= expiresAtMs` after `loadCurrentAccounts` and `syncSocketMembership`, immediately before `socket.emit` (lines 316–323). Deterministic unit test pauses `prisma.user.findMany`, advances controlled `Date.now()`, and asserts disconnect with no emit for the expired socket and delivery to the valid control.
2. **P2 (concurrent delivery during pending auth):** Confirmed `handleConnection` sets `client.data.authState = 'pending'` synchronously before the first `await`, `'rejected'` on all failure/catch paths, and `'authenticated'` after `syncSocketMembership`. `emitToAuthorizedSockets` skips pending sockets without disconnecting or emitting, while non-pending sockets with missing/invalid `expiresAtMs` fail closed. Deterministic unit tests verify both the pending-auth concurrent delivery flow and the malformed-socket fail-closed edge case.

### Independent verification commands and results

Environment: Windows, PowerShell 5.1, Docker `29.9.3`, disposable `postgres:16-alpine` container `cucsur-sec-002-a05-timing-review-pg` (`127.0.0.1:5785`, `--tmpfs`, `--rm`, stopped and removed after verification).

- `pnpm test --force`: 9 suites, 50/50 unit tests passed.
- `prisma migrate deploy`: 18 migrations applied cleanly.
- `pnpm test:e2e`: API build + 12 scenarios passed (13/13 tests including parent, with pre-existing `pg` deprecation warning).
- `git -c core.whitespace=cr-at-eol diff --check`: exited 0 (CRLF/LF warnings only on pre-existing baseline files).
- No application source code was modified during review.
