# Next session

**A01–A15, A16 (API/E2E + web smoke), A17 (mobile `tsc` + CI), A18 docs + dual `MailService`/SLA timezone (PR #20), `CUCSUR-MOB-006` registration UI (PR #22), and `CUCSUR-OSS-014` cleanup (PR #23) merged in `main` (`43ee4ae`)**

- **Current branch:** `docs/cucsur-oss-014-unsplash-notices` (branched from `main` at `43ee4ae`, PR open).
- **Included in this PR:**
  - `THIRD_PARTY_NOTICES.md`: documented Unsplash banner/header photography (Unsplash License, excluded from MIT relicensing).
  - `docs/tasks/CUCSUR-OSS-014.md`: marked banner photography license review as `Done`.
  - `docs/HANDOFF.md`: refreshed checkpoint after PRs #20–#23.
- **Remaining open items:**
  1. **Physical mobile device verification (A16):** manual Android/iOS checks (4 role journeys, A11 reassignment, A13 session isolation, `CUCSUR-MOB-006` registration + `reportesmobile://auth` deep link, camera/gallery permissions, keyboard/scroll, themes, `ActionText` underline wrapping).
  2. **Production email & domain (`CUCSUR-AUTH-009`):** confirm campus IT SMTP relay or DNS subdomain (`SPF`/`DKIM`/`DMARC`) for Resend, or provision a dedicated domain and configure `APP_WEB_URL`.
  3. **`CUCSUR-OSS-014` final check:** clean-clone verification on Node 24 before making the repository public.
  4. **`CUCSUR-DEPS-010`:** trace and migrate compatible upgrades for the 16 deprecated lockfile entries.
  5. **`CUCSUR-OPS-007` / `CUCSUR-OPS-012`:** backup/restore runbook (PostgreSQL + `uploads`) and deployment/rollback procedure once VM details are confirmed.

## Fresh chat prompt

    Check git status, branch, and docs/HANDOFF.md.
    Verify whether docs/cucsur-oss-014-unsplash-notices has been merged into main (43ee4ae).
    Pick the next task:
    (1) CUCSUR-DEPS-010 (16 deprecated lockfile entries),
    (2) CUCSUR-OPS-007 / CUCSUR-OPS-012 (backup/restore runbook & deploy/rollback docs), or
    (3) Record results of manual physical mobile device verification (A16).
    Do not commit, push or merge without maintainer approval.
