# Pilot queue

Use Ready → Active → Review → Done. Track evidence by task ID. Limit the active column to one change per contributor.

| ID | Outcome | Acceptance |
| --- | --- | --- |
| CUCSUR-QA-001 | Reproducible baseline | Frozen install, peer report, API units, both builds and Expo startup captured on clean checkout |
| [CUCSUR-SEC-002](CUCSUR-SEC-002.md) | Review/Done · A01–A05, A08, A09 (+ residuals), A15, A16 merged | Own, headed, unrelated and reassigned resource cases tested through HTTP and Socket.IO |
| CUCSUR-CI-003 | Pull request checks | Clean runner reproduces baseline and fails on a broken assertion |
| CUCSUR-API-004 | Active · A06/A07 (PR #9) and A10/A12 (PR #10) merged | Disposable PostgreSQL proves both creation branches, deadlines and atomic history |
| CUCSUR-E2E-005 | Web journeys | Playwright completes both paths with isolated role sessions |
| CUCSUR-MOB-006 | Mobile pilot | [Type check](#mobile-type-check) passes before device verification. Four role journeys demonstrated against the same API |
| CUCSUR-OPS-007 | Recovery and capacity | Restore database and media, record measurements and draft server request |
| CUCSUR-REL-008 | Release candidate | Verify permissions, license, clean deployment, rollback and demo |
| CUCSUR-AUTH-009 | Week 1 · A02 merged (PR #8); prod SMTP pending | Local mail sink proves verification, expiry, replay denial and atomic invitation redemption; institutional SMTP relay or Resend still open |
| CUCSUR-DEPS-010 | Week 1 · Deprecations | Trace all 16 entries with pnpm why, migrate compatible parents, record blockers and rerun checks |
| [CUCSUR-AUDIT-011](CUCSUR-AUDIT-011.md) | Review · Functional and security audit documented | [Audit report](../audits/CUCSUR-AUDIT-011.md) with verification, release gates and prioritized remediation |
| CUCSUR-OPS-012 | After VM confirmation · CD | Manual staging gate, smoke checks, backup and verified rollback before production |
| CUCSUR-PROD-013 | Design · Urgent incidents | Campus signs off staffed channels, acknowledgement deadline and fallback before activation |
| [CUCSUR-OSS-014](CUCSUR-OSS-014.md) | Active · Publication checklist drafted | Confirm asset permissions, scan tracked files and validate setup from a clean clone |

For each active task record owner, scope, exclusions, dependencies, acceptance examples, commands, results and review findings. QA-001 excludes framework upgrades. Document failures as follow-up fixes before declaring the baseline green.

## Audit remediation order

1. **Merged · CUCSUR-SEC-002.** A01, A03, A04, [A05](../audits/CUCSUR-SEC-002-A05.md#independent-review-of-the-timing-follow-up), A08, A09 (+ residuals `e76975e`, PR #7), A15, and A16 (`6dac116`, PR #6) are integrated into `main`.
2. **Merged (prod SMTP open) · CUCSUR-AUTH-009.** A02 API, local SMTP sink E2E, web `/auth/verify-email`, and updated registration flow are merged in `main` (`7e11d03`, PR #8). Production email provider (institutional SMTP relay or Resend) remains open.
3. **Active · CUCSUR-API-004 / CUCSUR-OPS-007 / CUCSUR-OPS-012.** A06/A07 (`aefb38e`, PR #9) and A10/A12 (`7616b7b`, PR #10) are merged in `main`. Remaining gate items: A14, retention, limits and deployment rehearsal.
4. **CUCSUR-QA-001 / CUCSUR-CI-003 / CUCSUR-DEPS-010 / CUCSUR-E2E-005 / CUCSUR-MOB-006.** Verify production web startup, clean-runner and dependency evidence, browser and device journeys, mobile reassignment and session isolation (A11, A13, A16, A17 and A19).
5. **CUCSUR-REL-008.** Reassess pilot exposure after the gates close. Follow the separate product and publication decisions for A18.

## Mobile type check

Make these fixes the first implementation slice of CUCSUR-MOB-006, before the Android/iOS role journeys. The acceptance command is `pnpm --filter reportes-mobile exec tsc --noEmit`. Require zero diagnostics, then rerun Android export and smoke-test inputs, theme styles and evidence preview on a device.

| Diagnostics | Locations | Remediation |
| --- | --- | --- |
| One CSS module declaration error | [Mobile entry](../../apps/mobile/src/app/index.tsx#L1) | Declare the stylesheet import for TypeScript and retain the existing Metro styling entry point. |
| Three incompatible React Native ref types | [Input](../../apps/mobile/src/components/forms/input.tsx#L124), [evidence preview](../../apps/mobile/src/components/reports/evidence-preview.tsx#L72), [blur target](../../apps/mobile/src/context/blur-target-context.tsx#L17) | Type the refs as native instances accepted by the installed component definitions. Verify input focus and the Android blur target. |
| Two references to the missing `NamedStyles` export | [Theme helper](../../apps/mobile/src/hooks/use-theme.ts#L42) | Use supported React Native style typing for the style factory and hook, preserving the inferred keys. |
