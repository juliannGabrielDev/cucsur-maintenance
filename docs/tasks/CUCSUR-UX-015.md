# CUCSUR-UX-015 · Web and mobile UX audit

**Owner** Assigned UX reviewer. **Status** Done for the [audit package](../audits/CUCSUR-UX-015.md#session-14-synthesis), integrated in PR #27 at `66639b5`. [Remediation](UX_REMEDIATION.md) and pilot approval remain open.

## Publication review

**Documentation suitable for draft PR.** Separate evidence review against c58f362 by Codex. This is a second pass by the same assistant. Maintainer approval remains open. Checked the 39 IDs against the register and board, including severity, coverage gaps, dependencies and the four role journeys. The scope permits documented gaps. No basis to lift the pilot hold.

- **P1 · UX-012.** Independently exercised both schemas. See [baseline and regression criteria](CUCSUR-UX-021.md#baseline). The original register also requested a detail redirect. The board separates that UX-013 concern under task 034 so valid creation can be verified independently.
- **P1 · UX-003/004, UX-017.** Confirmed fixed values in `apps/web/app/pages/manager/index.vue`, the greeting in `apps/mobile/src/app/(manager)/(tabs)/index.tsx` and the unresolved BasePagination reference in `apps/web/app/pages/technician/history.vue`. Compare against known work, check alternate native tabs and reach history page two. UX-004 remains provisional.
- **P1 · UX-018/038.** Compared the head and manager report pages with `apps/api/src/modules/reports/reports.service.ts`. The head action includes approved faults while the API denies them. Manager rejection omits approved services. Four notification send sites support a coverage concern. Verify allowed and denied transitions and actual delivery to authorized recipients before closure.
- **Evidence limits.** The remaining observations rely on session evidence. No browser replay, live API, native device, assistive technology or participant rerun in this review. UX-002 remains partial. Preserve P1 and P2 as impact classifications, not claims of reproduction across clients. Product decisions remain explicit dependencies.

Can each role identify the next action, complete it and recover from a mistake? Start with [the evidence matrix](../audits/CUCSUR-UX-015.md). Preserve [pilot audit](../audits/CUCSUR-AUDIT-011.md) findings and release gates separately.

## Review sequence

1. Complete session 01 first. Build the inventory and establish the coverage denominator before testing individual screens. In session 02 compare sign-in on both clients and capture validation timing and message presentation separately. Include registration, verification and return to sign-in.
2. Compare manager home with a known nonempty queue and a genuinely empty queue. Check failed loading and navigation to the relevant work.
3. Trace a fault and a service request through the roles in [reporting rules](../product/REPORTING.md). Record ownership, next action, navigation, status and recovery at each handoff. Respect the smaller mobile scope.
4. Review Spanish copy, hierarchy, consistency, loading, empty and offline states against the [web guide](../../apps/web/DESIGN.md) and [mobile guide](../../apps/mobile/notes/DESIGN.md). Use Nielsen heuristics and WCAG 2.2 AA as review references. Check keyboard order, visible focus, labels, error announcements, contrast, text enlargement, touch targets and software keyboard overlap where applicable.

## Evidence and completion

Use synthetic accounts and disposable local services. Record revision, commands, environment, viewport or device, theme, steps, expected and observed results, and sanitized evidence. Distinguish inspection, runtime observation and participant feedback. Record unavailable checks with a reason and next action. Never infer mobile behavior from web.

Use the finding template and priority scale below. Escalate access or data risks to the pilot review immediately.

Move to Review when every matrix cell has evidence or an explicit gap or scope rationale, findings map to follow-ups and the report recommends what must change before the pilot. Resolve review comments before Done. Split fixes into short branches by acceptance outcome. Exclude application edits, permission changes, production access and release approval from this audit.

## Session plan

Use a fresh chat per reviewable outcome. Update the cumulative report and handoff after each session with the last completed check, evidence, gaps and next action. The blocks below are coverage hypotheses. Confirm actual routes and role access before treating a feature as required. B15–B18 are expected on web only. Check both clients elsewhere.

| Session | Blocks | Evidence to produce |
| --- | --- | --- |
| 01 | B01–B20 | Reconciled inventory, exclusions, unresolved entries and coverage baseline |
| 02 | B01 authentication, B02 onboarding | First entry, correction, failed login, registration, invitations, verification, return links and any recovery entry points |
| 03 | B03 navigation | Entry and exit paths, role menus, back behavior, deep links and lost context |
| 04 | B04 home | Compare next actions for all four roles against known workload and empty queues |
| 05 | B06 faults, B07 services | Required fields, applicable evidence, permissions, interrupted entry and submission |
| 06 | B08 lists, B09 detail | Search, filters, pagination, return position, history and status comprehension |
| 07 | B10 department decisions | Switch departments, inspect evidence, approve and reject with reasons |
| 08 | B11 assignment, B13 verification | Manager triage, priority, assignment, reassignment, verification, reopening and closure |
| 09 | B12 execution | Technician assignment discovery, start, work log and resolution |
| 10 | B15 users and technicians, B16 departments, B17 access codes, B18 statistics and exports | Administrative safeguards, validation, data interpretation and export feedback |
| 11 | B05 profile and preferences, B14 notifications | Preference persistence, delivery context and destination |
| 12 | B19 global states, B20 design and accessibility | Consolidate repeated defects across components, themes and platforms |
| 13 | Cross-role journeys | Trace both report types end to end, including exceptional paths and evidence gaps |
| 14 | Synthesis | Prioritized backlog, dependencies, pilot recommendation and participant study plan |

### Session 01 procedure

From the repository root, record the branch, revision and local changes. Start discovery with these read-only commands.

```powershell
git status -sb
git rev-parse HEAD
rg --files apps/web/app/pages apps/mobile/src/app
rg --files apps/web/app/components apps/web/app/layouts apps/mobile/src/components
```

1. Reconcile file-based routes with middleware, redirects, Expo route groups, tabs, menus, notification targets and deep links. Record unreachable or uncertain paths. Classify layouts and redirects separately. Collapse dynamic IDs into one route pattern.
2. Inspect non-route interactions such as drawers, dialogs, sheets and multistep forms. Catalog shared controls by source and link their consumers. Include loading, skeleton, error and empty components.
3. Map each distinct user-facing surface to the [inventory template](../audits/CUCSUR-UX-015.md#session-01-inventory). Split role variants only when actions or content differ. Link reused surfaces to every applicable journey. Compare against product scope and log missing capabilities separately.
4. Reconcile every candidate with a row, alias, supporting component or documented exclusion. Account for all 20 blocks. Report unresolved candidates before freezing the baseline. Pass a prioritized list of authentication entry points to session 02.

Count unique in-scope surface IDs per client. Report inspection coverage and completed runtime coverage separately as reviewed IDs divided by in-scope IDs. Runtime completion requires evidence for all applicable scenarios including recovery where relevant. A reproduced failure counts as tested. Partial and blocked rows remain in the denominator. Exclude only justified out-of-scope items. Track Android and iOS results separately. Record baseline changes by revision and avoid percentages until the denominator is known.

## Evaluation protocol

For each surface, inspect source, walk through a task without hints and then exercise the running client when available. Ask whether the user can identify the goal, discover the action, predict its effect and understand the result. Record hesitation, unnecessary steps, memory demands and who owns the next action.

- **Heuristics.** Check status visibility, familiar language, user control, consistency, error prevention, recognition, efficiency, minimalism, error recovery and help. Link findings to the applicable principle.
- **Visual hierarchy.** Check primary action, typography, spacing, alignment, density, long Spanish content, icons and responsive layout against the project’s neo-brutalist design guides.
- **Interaction.** Check affordances, back and cancel, preservation of input, destructive confirmations, progress indicators, duplicate submissions and success feedback.
- **Forms.** Check persistent labels, optional fields, hints, autofill, password visibility, keyboard order, disabled states, validation timing, correction, focus and retry without losing valid values.
- **Language.** Prefer actionable campus Spanish. For example, use “Ingresa un correo electrónico válido” for format errors and “El correo o la contraseña son incorrectos” for denied credentials. Avoid raw server messages. Distinguish an empty queue from an unavailable service.
- **Accessibility.** Include non-color cues, reduced motion, reading order and screen reader feedback alongside the checks above. Record the tested criterion, tool and manual result. Automated checks alone cannot establish conformance.
- **Components.** Compare inputs, selectors, buttons, tables, cards, alerts, toasts, dialogs, skeletons, empty states and error views. Link recurring symptoms to one shared finding and list affected consumers.

### State and environment matrix

For each row mark applicable scenarios passed, failed, partial, blocked, pending or excluded with rationale. Exercise first load, slow loading, populated, empty, filtered zero results, long data, offline, server failure, retry, expired session, denied access, pending action, success and duplicate attempts. Repeat relevant checks in light and dark themes.

| Method | Evidence |
| --- | --- |
| Source inspection | Route, component, validation schema, styles and state transitions with file references |
| Web runtime | Playwright or interactive browser, desktop and narrow viewports, keyboard, network simulation, screenshots and available accessibility checks |
| Native runtime | Expo build, OS and version, emulator or physical device, safe areas, text scaling, gestures, back navigation, scrolling, software keyboard and camera/gallery permissions |
| Participant observation | Consented, anonymized task outcomes, independent of reviewer findings |

Record responsive web separately from native apps. Keep physical pilot verification under A16. Reference overlapping evidence without closing unrelated gates.

### Cross-role walkthroughs

- **Member.** Register, verify, sign in, report a fault with evidence, follow status and notifications, then inspect the resolution. Repeat for a routine service using its own routing rules.
- **Department head.** Find pending work, select the applicable department, inspect the fault, approve or reject with a reason and verify the member can understand the decision.
- **Manager.** Discover outstanding work, prioritize, assign, monitor, verify and close. Repeat with reassignment and reopening.
- **Technician.** Discover the assignment, review context and evidence, start, document work and resolve. Confirm what remains visible after reassignment.

Trace the same synthetic records across role sessions. Check cancellation where allowed, notifications, next owner and available actions at each transition. Record unexpected permissions separately.

## Finding template and triage

Copy this structure into the report for each confirmed issue. Keep existing IDs stable. Mark user reports, design preferences and unverified hypotheses explicitly.

```text
UX-NNN · Short title · Status · Block and surface IDs
Role, client, revision, environment, evidence method
Preconditions and numbered steps
Expected behavior and reference
Observed behavior and sanitized evidence
Impact, frequency, reach, recovery and priority rationale
Proposed change, owner task and dependencies
Acceptance examples, failure case and regression check
Retest revision, outcome and remaining gaps
```

| Priority | Decision rule |
| --- | --- |
| P0 | Critical loss of data or unintended irreversible action. Stop the affected test and escalate immediately |
| P1 | Core task blocked or operational decision misled |
| P2 | Recoverable friction, confusing navigation or premature validation |
| P3 | Minor inconsistency with limited impact |
| Opportunity | Improvement or preference without demonstrated harm |

Review proposed solutions before implementation. Route shared form patterns through DS-019, authentication fixes through UX-020 and home decisions through PROD-016 before WEB-017 or MOB-018. Retest representative consumers after fixes. Keep audit completion, remediation and pilot approval separate.

## Moderated usability study

Once a stable build is available, recruit representatives of all four roles with consent. Use synthetic tasks, avoid coaching and record any assistance. Define success and start/end events before each task. For example, ask a member “Encontraste una fuga de agua en un salón. Solicita su reparación y muestra cómo consultarías el avance.” Success requires submitting the correct report and finding its status.

Give heads a pending decision, managers an unassigned request and technicians an assigned job. Measure unassisted completions over attempts, assisted completions, elapsed time, errors, help requests, abandonment, perceived difficulty and satisfaction. Report sample size by role and platform. Keep personal data and raw recordings out of Git. If participants are unavailable, deliver the study plan and identify the evidence gap.

## Final package

Link the reconciled inventory, coverage by client, findings with sanitized visual evidence where available, accessibility and design consistency assessment, incomplete capabilities, cross-role results, prioritized remediation queue and study plan. State pilot blockers, accepted limitations, unresolved decisions and the next owner for each risk.
