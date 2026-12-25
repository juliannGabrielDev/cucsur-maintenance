# UX remediation board

[Audit evidence](../audits/CUCSUR-UX-015.md) · [Pilot decision](../audits/CUCSUR-UX-015.md#order-and-pilot-decision) · [Queue](README.md)

**Next** [CUCSUR-UX-021](CUCSUR-UX-021.md) (PR #29 `88ca841`, PR #30 `32db32b`) and [CUCSUR-UX-022](CUCSUR-UX-022.md) (PR #31 `da6414e`, PR #32 `ae61f1e`) are merged on `origin/main` (`UX-012` and `UX-018` stay open pending Android/iOS device QA). Active slice: [CUCSUR-UX-023](CUCSUR-UX-023.md) web (+ API history) in `Review` on `fix/cucsur-ux-023-web-safe-reassignment` (from `ae61f1e`). One active outcome per contributor. This board owns live status. Keep the original audit as evidence at c58f362.

| Tasks done | Findings verified | P1 verified | P2 verified | Ready | Review | Planned |
| --- | --- | --- | --- | --- | --- | --- |
| 0/27 | 0/39 | 0/14 | 0/25 | 1 | 3 | 23 |

## Work queue

Both covers web, Android and iOS. Native covers both OSs. Dependency numbers refer to task suffixes. UX-NNN in the findings column always refers to an audit finding. Definition tasks enable fixes without counting findings twice. The task prefix identifies the responsible discipline. UX belongs to client engineering with design review. Assign a named contributor when activating a row.

| Task | Priority and outcome | Findings | Target | Depends on | Status | Acceptance check | Evidence | PR / main SHA |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CUCSUR-PROD-016 | Definition · Manager home | — | Both | — | Ready | Approve role actions, KPI definitions, queue sources and native boundaries for 017 and 018 | — | — |
| CUCSUR-WEB-017 | P1 · Manager dashboard | UX-003 | Web | 016 | Planned | PROD-016 defines metrics and scope first. Verify nonempty, empty, filtered and unavailable counts against authorized queues | — | — |
| CUCSUR-MOB-018 | P1 provisional · Manager start | UX-004 | Native | 016 | Planned | After PROD-016, test alternate tabs and direct access to daily work on both OSs before confirming severity | — | — |
| CUCSUR-DS-019 | Definition · Form feedback | — | Both | — | Planned | Approve timing, focus, announcements and field versus form examples in both design guides for 020 and 034 | — | — |
| CUCSUR-UX-020 | P2 · Authentication | UX-001, UX-002 | Both | 019 | Planned | After DS-019, test neutral first input, blur, first invalid focus, cleared rejection, accessible retry and remembered email | — | — |
| [CUCSUR-UX-021](CUCSUR-UX-021.md) | P1 · Service creation | UX-012 | Both | — | Review (both merged, device QA open) | Reject missing or blank service descriptions inline without POST. Submit one valid service per client | Web PR #29 (`88ca841`); mobile PR #30 (`32db32b`); Android/iOS device QA pending | PR #29 (`88ca841`) · PR #30 (`32db32b`) |
| [CUCSUR-UX-022](CUCSUR-UX-022.md) | P1 · Role actions | UX-018 | Both | — | Review (both merged, device QA open) | Check the API role/state matrix including approved faults and services. No unauthorized list fetch or unassigned work log | Web PR #31 (`da6414e`); mobile PR #32 (`ae61f1e`); Android/iOS device QA pending | PR #31 (`da6414e`) · PR #32 (`ae61f1e`) |
| [CUCSUR-UX-023](CUCSUR-UX-023.md) | P1 · Safe reassignment | UX-025 | Both | 022 | Review (web/API ready, mobile pending) | After 022, exclude inactive staff, reset selection between reports and identify current and new assignees without raw IDs | API Jest 111/111, builds exit 0, Playwright reassign test passed (`service-description` rerun 5/5) | Pending maintainer PR/merge |
| CUCSUR-UX-024 | P1 · Home load integrity | UX-009 | Both | — | Planned | Fail counts and lists separately. Retry refreshes both without showing false zero work | — | — |
| CUCSUR-WEB-025 | P1 · Technician history | UX-017 | Web + archive review | — | Planned | Reach page two by keyboard, preserve filters and exclude active statuses. Check native archive scope | — | — |
| CUCSUR-UX-026 | P1 · Administrative writes | UX-022, UX-030 | Both | B15/B16 decision (native) | Planned | Failed department, user and code mutations retain context, explain failure and allow retry. Scope native controls first | — | — |
| CUCSUR-UX-027 | P1 · Profile saves | UX-033 | Both | — | Planned | Rejected edits and avatar updates retain input. Verify saved values after reload and check native theme and specialty labels | — | — |
| CUCSUR-UX-028 | P1 · Error recovery | UX-035 | Both | — | Planned | Broken links, offline starts and denied details offer a working role-safe exit or retry on both clients | — | — |
| CUCSUR-DS-029 | P1 · Contrast | UX-036 | Both | — | Planned | Measure text, controls, errors, icons and spinners in both themes. Verify active font and critical contrast after token changes | — | — |
| CUCSUR-API-030 | P1 · Handoff events | UX-038 | API + both | Recipient matrix | Planned | Approve recipient matrix first. Test each transition, cancellation and displaced technician against authorized and unrelated recipients, including stale links | — | — |
| CUCSUR-MOB-031 | P1 · Native inbox | UX-032 | Native | 030 | Planned | After 030, every role can discover relevant events, open authorized detail and recover from failed loads. Retest read/delete and delivery | — | — |
| CUCSUR-UX-032 | P2 · Navigation | UX-005, UX-006, UX-007, UX-008 | Web | 028 | Planned | After 028, open service from empty state, restore safe return route, dismiss drawer by keyboard and remove dead help targets | — | — |
| CUCSUR-UX-033 | P2 · Queue meaning | UX-010, UX-011 | Both | 024 | Planned | After 024, distinguish services from fault totals and separate specialty previews from assignments | — | — |
| CUCSUR-UX-034 | P2 · Submission feedback | UX-013, UX-014, UX-015, UX-016 | Both | 021 + 019 | Planned | After 021 and DS-019, confirm destination, prevent duplicate uploads, explain invalid input and protect drafts. Test evidence access and permission denial | — | — |
| CUCSUR-UX-035 | P2 · List controls | UX-019 | Both | 025 | Planned | After 025, operate narrow filters, pagination and archives by keyboard and touch | — | — |
| CUCSUR-UX-036 | P2 · Report comprehension | UX-020, UX-021, UX-039 | Both | 022 + 028 | Planned | After 022 and 028, show Spanish type-specific details, attention, owner, next step and reasons. Test retry and keyboard evidence access | — | — |
| CUCSUR-UX-037 | P2 · Head decisions | UX-023, UX-024 | Both | 022 + 026 | Planned | After 022 and 026, reset decision errors on dismissal, verify department context, badges, links and visible rejection reason | — | — |
| CUCSUR-UX-038 | P2 · Manager controls | UX-026, UX-027 | Both | 023 | Planned | After 023, test accessible dialogs, failed loads, reopen validation and labeled priority changes with refreshed charts and terminal guards | — | — |
| CUCSUR-UX-039 | P2 · Technician work | UX-028, UX-029 | Both | 022 | Planned | After 022, test work-log reset, validation and Spanish copy. Find reopened jobs and reasons with accurate active search | — | — |
| CUCSUR-WEB-040 | P2 · Exports and codes | UX-031 | Web | — | Planned | Preserve date filters, explain export errors and make import and code actions discoverable | — | — |
| CUCSUR-WEB-041 | P2 · Web inbox | UX-034 | Web | 030 | Planned | After 030, distinguish failure from empty and operate actions by touch and keyboard with visible retry | — | — |
| CUCSUR-DS-042 | P2 · Accessible structure | UX-037 | Both | — | Planned | Check language, landmarks, skip navigation, focus return, dialog names, motion settings and native announcements across consumers | — | — |

## Updating the board

Follow the [project handoff](../DEVELOPMENT_STANDARDS.md#task-handoff). Link each prepared brief in the Task column. For example, after UX-021 web, keep the same brief for mobile and log web evidence separately. At the final UX-021 slice, the finishing agent prepares `CUCSUR-UX-022.md` using the [template](TEMPLATE.md) if priorities and dependencies still support it. Link it here and in the handoff. Do not close UX-012 while required device checks are outstanding.

- Planned → Ready when scope, dependencies and a failure example are clear. Active records the contributor, branch and client slice below. Use Blocked with reason, owner and next check for missing dependencies.
- Move to Review when code, tests and documentation are ready. Record actual positive and negative results by platform. Link the PR and evidence. Never count a mock, code inspection or a merged web slice as native runtime verification.
- After verifying integration on origin/main, record the merged SHA and follow-up evidence in the next documentation update. Mark Done only after all applicable checks pass, review blockers close and residual risks have an owner. Reopen regressions and adjust totals.
- Track partial closures per finding below. Count distinct verified IDs only once across platforms. Update the summary on each status change. Preserve links to each PR when a task spans branches. Prioritize 021, 022, 023 and 024. Schedule 019 and 042 before repeated form work. Verify 030 with 041 before recommending launch.

## Verification log

| Task / finding | Contributor and branch | Client / build | Commands and pass, failure or gap | PR / integrated SHA | Verified IDs or next action |
| --- | --- | --- | --- | --- | --- |
| CUCSUR-UX-021 / UX-012 | Unassigned | Both schemas at c58f362 | [Baseline reproduction](CUCSUR-UX-021.md#baseline) | — | Open · implement web first |
| CUCSUR-UX-021 / UX-012 | Agent on `fix/cucsur-ux-021-web-service-description` (from `1f52b02`) | Web (Node v26.13.1, Nuxt 4.4.2, Playwright 1.66.1) | `pnpm --filter reportes-web exec node --test tests/service-schema.test.mjs` (3/3 passed); `pnpm --filter reportes-web build` (exit 0); `pnpm --filter reportes-web exec playwright test` (12/12 passed, 9.1s) covering missing/whitespace blocking, ARIA error association, preserved fields, clearing on correction, single trimmed POST and all 4 role wrappers; `git -c core.whitespace=cr-at-eol diff --check` (clean). Live API submission not run. | PR #29 / `88ca841` | Web slice merged · mobile implemented below |
| CUCSUR-UX-021 / UX-012 | Agent on `fix/cucsur-ux-021-mobile-service-description` (from `88ca841`) | Mobile (Node v26.13.1, Zod 4.4.3, TS 6.0.3) | `pnpm --filter reportes-mobile exec node --test tests/service-description.test.mjs tests/registration.test.mjs` (9/9 passed); `pnpm --filter reportes-mobile exec tsc --noEmit` (0 errors); `git -c core.whitespace=cr-at-eol diff --check` (clean). Android/iOS device runtime checks and live API submission not run on this Windows host. | PR #30 / `32db32b` | Mobile slice merged · `UX-012` stays open until Android/iOS checks pass |
| CUCSUR-UX-022 / UX-018 | Agent on `fix/cucsur-ux-022-web-role-actions` (from `82f59c3`) | Web (Linux, Nuxt 4.4.2, Playwright) | `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build` (exit 0); `pnpm --filter reportes-web exec playwright test` (17/17 passed, 9.6s) covering zero `/users/technician/list` fetches for Member/Head/Technician (SSR + client), Head `Rechazar` hidden on `APPROVED` fault and visible on `PENDING_APPROVAL`, and Manager `Rechazar` on `APPROVED` service triggering `PATCH /reports/:id/reject` + technician list fetch. Live API run not executed. | PR #31 / `da6414e` | Web slice merged · mobile implemented below |
| CUCSUR-UX-022 / UX-018 | Agent on `fix/cucsur-ux-022-mobile-role-actions` (from `da6414e`) | Mobile (Linux, Node, TS) | `pnpm --filter reportes-mobile exec node --test tests/report-actions.test.mjs tests/service-description.test.mjs tests/registration.test.mjs` (13/13 passed); `pnpm --filter reportes-mobile exec tsc --noEmit` (0 errors). Android/iOS device runtime checks and live API submission not run on this Linux host. | PR #32 / `ae61f1e` | Mobile slice merged · `UX-018` stays open until Android/iOS checks pass |
| CUCSUR-UX-023 / UX-025 | Agent on `fix/cucsur-ux-023-web-safe-reassignment` (from `ae61f1e`) | Web + API (Linux) | API Jest 13/13 suites (111/111 passed), `nest build` exit 0, `nuxt build` exit 0; Playwright 17/18 (1 timeout on `context.close()` under load), `service-description.spec.ts` rerun 5/5 (5.9s); new reassign test passed (2.4s). Live API run not executed. | Pending maintainer PR/merge | Web/API slice ready for review · mobile slice follows after web integration |
