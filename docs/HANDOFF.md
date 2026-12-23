# Next session

**A01–A15, A16 (API/E2E + web smoke), A17 (mobile `tsc` + CI), A18 docs + dual `MailService`/SLA timezone (PR #20), `CUCSUR-MOB-006` registration UI (PR #22), `CUCSUR-OSS-014` cleanup + Unsplash notices (PRs #23, #24) merged in `main` (`74aa26d`) · `CUCSUR-DEPS-010` triaged on `docs/cucsur-deps-010-triage`**

- **Current branch:** `docs/cucsur-deps-010-triage` (branched from `main` at `74aa26d`, uncommitted docs only — awaiting maintainer approval to commit/push/merge).
- **Remaining open items before pilot / public release:**
  1. **Physical mobile device verification (A16):** manual Android/iOS checks (4 role journeys, A11 reassignment, A13 session isolation, `CUCSUR-MOB-006` registration + `reportesmobile://auth` deep link, camera/gallery permissions, keyboard/scroll, themes, `ActionText` underline wrapping).
  2. **Production email & domain (`CUCSUR-AUTH-009`):** confirm campus IT SMTP relay or DNS subdomain (`SPF`/`DKIM`/`DMARC`) for Resend, or provision a dedicated domain and configure `APP_WEB_URL`.
  3. **`CUCSUR-OSS-014` final check:** clean-clone verification on Node 24 before making the repository public.
  4. **`CUCSUR-OPS-007` / `CUCSUR-OPS-012`:** backup/restore runbook (PostgreSQL + `uploads`) and deployment/rollback procedure once VM details are confirmed.
  5. **`CUCSUR-DEPS-010` upgrade PR (deferred):** upgrade direct `eslint@9.39.5` → ESLint 10 in a dedicated compatibility branch after plugin checks; track remaining 15 transitive deprecations.

## Fresh chat prompt

    Check git status, branch, and docs/HANDOFF.md.
    Verify whether docs/cucsur-deps-010-triage has been merged into main (74aa26d).
    Pick the next task:
    (1) CUCSUR-OPS-007 / CUCSUR-OPS-012 (backup/restore runbook & deploy/rollback docs),
    (2) Record results of manual physical mobile device verification (A16), or
    (3) ESLint 10 compatibility upgrade branch (CUCSUR-DEPS-010).
    Do not commit, push or merge without maintainer approval.
