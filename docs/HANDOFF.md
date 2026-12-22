# Next session

**A01–A15, A16 (API/E2E + web smoke), A17 (mobile `tsc` + CI) merged in `main` (`4c727e9`) · A18 docs + API MailService/SLA slice on `feat/a18-verification-email` (PR open)**

- **Current branch:** `feat/a18-verification-email` (branched from `main` at `4c727e9`). Unrelated local edits in `apps/api/prisma/seed.ts`, `package.json`, and `scripts/` were preserved untouched and excluded from the PR.
- **Included in `feat/a18-verification-email`:**
  - **A18 decisions & OSS checklist:** `docs/product/PILOT_DECISIONS.md`, `docs/product/REPORTING.md`, `docs/audits/CUCSUR-AUDIT-011.md`, `docs/tasks/README.md`, `docs/tasks/CUCSUR-OSS-014.md`.
  - **API dual `MailService` (`apps/api/src/modules/mail/mail.service.ts`):** `MAIL_PROVIDER=smtp` (default: implicit TLS / `STARTTLS`, `AUTH PLAIN`, `multipart/alternative` HTML+text, fail-closed in production) and `MAIL_PROVIDER=resend` (HTTPS API with `RESEND_API_KEY`, `html` + `text`), using `APP_WEB_URL`, `MAIL_FROM`, and the Neo-Brutalist Spanish HTML verification email template with `apps/web/public/mail-logo.png` and `apps/web/public/default-avatar.png`.
  - **Deferred follow-up (domain & production mail):** Confirm with campus IT whether they will supply an SMTP relay or a DNS subdomain (`SPF`/`DKIM`/`DMARC`) for Resend; otherwise provision a dedicated domain (registrar or GitHub Student Pack) and configure `MAIL_PROVIDER=resend`, `RESEND_API_KEY`, `MAIL_FROM`, and `APP_WEB_URL` on the VM before launch.
  - **API SLA timezone (`apps/api/src/modules/sla/sla.service.ts`):** `@Cron('0 8-17 * * 1-5', { timeZone: 'America/Mexico_City' })`.
  - **Verification:** `pnpm --filter reportes-backend test` (13/13 suites, 111/111 passed) and `pnpm --filter reportes-backend build` (exit 0). Skipped live SMTP/Resend delivery and E2E rerun.
- **Next options after merging PR:**
  1. **Mobile onboarding UI (`CUCSUR-MOB-006`):** add registration, access-code validation, and email verification flow in `apps/mobile`.
  2. **Physical mobile device/emulator checks (remaining A16 item)** and **OSS publication audit (`CUCSUR-OSS-014`)**.

## Fresh chat prompt

    Continue from docs/HANDOFF.md after checking git status and branch.
    Verify whether feat/a18-verification-email has been merged into main, then proceed with the next approved slice:
    (1) Mobile registration & email verification UI (CUCSUR-MOB-006),
    (2) CUCSUR-OSS-014 asset/PII audit, or
    (3) Physical mobile device verification (A16).
    Do not commit, push or merge without maintainer approval.
