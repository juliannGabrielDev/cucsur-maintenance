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

## Release blockers

- Verify mailbox ownership for both registration paths and test concurrent invitation redemption. (API, local SMTP sink E2E, web `/auth/verify-email`, and updated web registration flow merged in `main` at `7e11d03`, PR #8; dual transport support in `MailService` — institutional SMTP relay with STARTTLS/TLS + AUTH by default, and Resend API selectable via env — merged in `main` at `8f683e8`, PR #20; campus IT relay/domain details and SPF/DKIM/DMARC remain open.)
- Complete evidence access review, security audit, Playwright journeys and physical device checks.
- Resolve or document 16 deprecated package versions. Direct ESLint 9 and transitive XML, glob, archive and build tooling need separate compatibility checks. Do not force major versions globally. Scripts for dotenv and skills remain unapproved.
- Validate the hosted workflow and rehearse deployment, recovery and rollback once VM details are confirmed. MIT selected. Review assets before publishing.
