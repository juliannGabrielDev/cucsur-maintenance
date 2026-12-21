# Pilot queue

Use Ready → Active → Review → Done. Track evidence by task ID. Limit the active column to one change per contributor.

| ID | Outcome | Acceptance |
| --- | --- | --- |
| CUCSUR-QA-001 | Reproducible baseline | Frozen install, peer report, API units, both builds and Expo startup captured on clean checkout |
| [CUCSUR-SEC-002](CUCSUR-SEC-002.md) | Active · A01–A05, A08, A09 and A15 merged; A16 verified locally on branch | Own, headed, unrelated and reassigned resource cases tested through HTTP and Socket.IO; A09 residual follow-ups open |
| CUCSUR-CI-003 | Pull request checks | Clean runner reproduces baseline and fails on a broken assertion |
| CUCSUR-API-004 | Integration suite | Disposable PostgreSQL proves both creation branches, deadlines and atomic history |
| CUCSUR-E2E-005 | Web journeys | Playwright completes both paths with isolated role sessions |
| CUCSUR-MOB-006 | Mobile pilot | [Type check](#mobile-type-check) passes before device verification. Four role journeys demonstrated against the same API |
| CUCSUR-OPS-007 | Recovery and capacity | Restore database and media, record measurements and draft server request |
| CUCSUR-REL-008 | Release candidate | Verify permissions, license, clean deployment, rollback and demo |
| CUCSUR-AUTH-009 | Week 1 · Verified email | Local mail sink proves verification, expiry, replay denial and atomic invitation redemption |
| CUCSUR-DEPS-010 | Week 1 · Deprecations | Trace all 16 entries with pnpm why, migrate compatible parents, record blockers and rerun checks |
| [CUCSUR-AUDIT-011](CUCSUR-AUDIT-011.md) | Review · Functional and security audit documented | [Audit report](../audits/CUCSUR-AUDIT-011.md) with verification, release gates and prioritized remediation |
| CUCSUR-OPS-012 | After VM confirmation · CD | Manual staging gate, smoke checks, backup and verified rollback before production |
| CUCSUR-PROD-013 | Design · Urgent incidents | Campus signs off staffed channels, acknowledgement deadline and fallback before activation |
| CUCSUR-OSS-014 | Before publication · Public release | Confirm asset permissions, scan tracked files and validate setup from a clean clone |

For each active task record owner, scope, exclusions, dependencies, acceptance examples, commands, results and review findings. QA-001 excludes framework upgrades. Document failures as follow-up fixes before declaring the baseline green.

## Audit remediation order

1. **Active · CUCSUR-SEC-002.** A01, A03, A04, [A05](../audits/CUCSUR-SEC-002-A05.md#independent-review-of-the-timing-follow-up), A08, A09 and A15 are integrated into `main`. A16 HTTP/E2E permission coverage is verified locally on `fix/cucsur-sec-002-a16-permission-e2e` (pending commit/merge). Close A09 residual follow-ups (DNS rebinding pinning and cross-user push subscription `upsert` collision).
2. **CUCSUR-AUTH-009.** Close A02 before enabling self-registration. Coordinate the mail sink and institutional SMTP decision with campus IT.
3. **CUCSUR-API-004 / CUCSUR-OPS-007 / CUCSUR-OPS-012.** Gate the pilot on assignment, concurrent transitions, retention, limits and deployment rehearsal (A06, A07, A10, A12 and A14).
4. **CUCSUR-QA-001 / CUCSUR-CI-003 / CUCSUR-DEPS-010 / CUCSUR-E2E-005 / CUCSUR-MOB-006.** Verify production web startup, clean-runner and dependency evidence, browser and device journeys, mobile reassignment and session isolation (A11, A13, A16, A17 and A19).
5. **CUCSUR-REL-008.** Reassess pilot exposure after the gates close. Follow the separate product and publication decisions for A18.

## Mobile type check

Make these fixes the first implementation slice of CUCSUR-MOB-006, before the Android/iOS role journeys. The acceptance command is `pnpm --filter reportes-mobile exec tsc --noEmit`. Require zero diagnostics, then rerun Android export and smoke-test inputs, theme styles and evidence preview on a device.

| Diagnostics | Locations | Remediation |
| --- | --- | --- |
| One CSS module declaration error | [Mobile entry](../../apps/mobile/src/app/index.tsx#L1) | Declare the stylesheet import for TypeScript and retain the existing Metro styling entry point. |
| Three incompatible React Native ref types | [Input](../../apps/mobile/src/components/forms/input.tsx#L124), [evidence preview](../../apps/mobile/src/components/reports/evidence-preview.tsx#L72), [blur target](../../apps/mobile/src/context/blur-target-context.tsx#L17) | Type the refs as native instances accepted by the installed component definitions. Verify input focus and the Android blur target. |
| Two references to the missing `NamedStyles` export | [Theme helper](../../apps/mobile/src/hooks/use-theme.ts#L42) | Use supported React Native style typing for the style factory and hook, preserving the inferred keys. |
