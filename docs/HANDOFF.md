# Next session

**CUCSUR-SEC-002 · A08, A09 and A15 merged; next is A16 (HTTP/E2E permission coverage) or CUCSUR-AUTH-009**

GitHub default branch: `main` (`bcf6ab4`).
- **Merged:** A01, A03, A04, A05 (`266c504` / `3a69666`), A08 (`0c6e770`, PR #1), A09 (`1a4ae1d`, PR #2), A15 (`bcf6ab4`, PR #3/#4).
- **Latest unit verification:** `pnpm test --force` — 9/9 suites, 59/59 passed.
- **Pending in `CUCSUR-SEC-002`:** A16 (HTTP/E2E role coverage on disposable PostgreSQL 16), plus A09 residual follow-ups (DNS rebinding pinning and cross-user push subscription `upsert` collision).
- **Next roadmap item after `CUCSUR-SEC-002`:** `CUCSUR-AUTH-009` (verified email, A02) before enabling self-registration.

## Fresh chat prompt

    Continue from docs/HANDOFF.md on a clean branch from main.
    Option 1: Close CUCSUR-SEC-002 A16 (HTTP/E2E permission coverage for A08, A09 and A15 on disposable PostgreSQL 16).
    Option 2: Start CUCSUR-AUTH-009 (verified email / A02) using a local mail sink.
    Do not commit, push or merge without maintainer approval.
