# Multi-Agent Development Workflow

This document defines the repository-scoped multi-agent workflow for **CUCSur Maintenance** using Google Antigravity (`agy` CLI 1.5.9) while remaining compatible with **Codex**.

`AGENTS.md` remains the single shared source of project rules. Existing documents (`docs/PROJECT_CONTEXT.md`, `docs/PROJECT_STATUS.md`, `docs/DEVELOPMENT_STANDARDS.md`, `docs/PROMPT_CONVENTIONS.md`, `docs/product/REPORTING.md`, and `docs/tasks/README.md`) remain authoritative. Do not duplicate project rules across agent files.

## 1. Shared principles

- **One writer per file.** Never assign two agents to edit the same file concurrently.
- **One acceptance outcome per session.** Keep changes small, vertical, and independently reviewable.
- **Preserve unrelated local work.** Check `git status`, branch, revision, and untracked files before editing.
- **Delegate only when worthwhile.** Do not activate every agent for every task.
- **Separate implementation and verification.** Implementation agents cannot approve their own work; `cucsur-reviewer` independently inspects evidence and must not modify application source during review.
- **Honest verification.** Record exact commands, failures, and skipped checks. Use disposable test fixtures—never production data, credentials, student records, or real uploads.
- **Human authorization required.** Never commit, push, merge, deploy, or publish without explicit maintainer approval.
- **Language rules.** Discuss decisions with the user in **Spanish**. Write code, technical documentation, and prompts in **English**. Keep campus-facing UI and academic deliverables in **Spanish**.

## 2. Agent roster and ownership boundaries

Custom agents live under `.agents/agents/<name>.md` and use YAML frontmatter fields `name`, `description`, `mainAgent`, `subagent`, and (for least-privilege documentation and future/CLI support) `tools`.

| Agent | Role | Primary ownership / scope | Mode | Intended `tools` |
| --- | --- | --- | --- | --- |
| `cucsur-orchestrator` | Task coordinator | Planning, delegation, dependency tracking, synthesis | `mainAgent: true`, `subagent: false` | Inherited session tools |
| `cucsur-architect` | Architecture reviewer | Module boundaries, contracts, ADRs (`docs/adr/`) | Advisory / read-only by default | `read_file`, `search_web`, `manage_task` |
| `cucsur-api` | Backend specialist | `apps/api/` (NestJS, TypeScript, Socket.IO) | Writer for assigned API files | `read_file`, `write_file`, `edit_file`, `run_command`, `manage_task`, `search_web` |
| `cucsur-web` | Web specialist | `apps/web/` (Nuxt, Vue, Zod, accessibility) | Writer for assigned web files | `read_file`, `write_file`, `edit_file`, `run_command`, `manage_task`, `search_web` |
| `cucsur-mobile` | Mobile specialist | `apps/mobile/` (Expo, React Native) | Writer for assigned mobile files | `read_file`, `write_file`, `edit_file`, `run_command`, `manage_task`, `search_web` |
| `cucsur-database` | Database specialist | `apps/api/prisma/` (schema, migrations, integrity) | Writer for assigned Prisma files | `read_file`, `write_file`, `edit_file`, `run_command`, `manage_task`, `search_web` |
| `cucsur-security` | Security reviewer | Auth, RBAC, session lifecycle, `docs/audits/` | Read-only by default | `read_file`, `search_web`, `manage_task` |
| `cucsur-qa` | QA specialist | Assigned tests (`apps/api/test/`, `*.spec.ts`) and verification runs | Disposable test execution | `read_file`, `write_file`, `edit_file`, `run_command`, `manage_task`, `search_web` |
| `cucsur-reviewer` | Independent reviewer | Diff/evidence inspection, acceptance verdict | Strictly read-only on source | `read_file`, `search_web`, `manage_task` |
| `cucsur-docs` | Documentation specialist | `docs/` status, ADRs, `docs/HANDOFF.md` | Writer for assigned docs | `read_file`, `write_file`, `edit_file`, `run_command`, `manage_task`, `search_web` |

### Observed capability limitation (CUCSUR-OPS-002)

In Antigravity `1.5.9`, invoking `cucsur-api`, `cucsur-qa`, and `cucsur-reviewer` via `invoke_subagent` returned **only** read-only and communication tools (`send_message`, `read_file`, `search_web`, `schedule`, `generate_image`, `call_mcp_tool`, `list_resources`, `read_resource`, `manage_task`)—even after adding explicit `tools:` entries to `.agents/agents/*.md`. None received `edit_file`, `write_file`, or `run_command`.

Practical implication:
- Treat delegated custom subagents in `invoke_subagent` as **read-only analysts/reviewers** unless verified otherwise in a fresh session.
- To let a specialist edit files and run commands directly, either launch it as a **primary session** (`agy --agent cucsur-api`), have the primary coordinator apply changes proposed by the subagent, or use the built-in `self` subagent when parallel write access is explicitly needed.

## 3. Agent selection matrix

| Task type | Primary agent(s) | Optional specialist | Required gate |
| --- | --- | --- | --- |
| Single-file bug fix or doc typo | Ordinary session (no delegation) | — | Direct check + `git diff --check` |
| API / Socket.IO behavior change | `cucsur-api` | `cucsur-security`, `cucsur-qa` | `cucsur-reviewer` |
| Security / RBAC / timing fix | `cucsur-api` + `cucsur-qa` | `cucsur-security` | `cucsur-reviewer` (separate session) |
| Prisma schema / migration | `cucsur-database` | `cucsur-architect`, `cucsur-api` | Clean disposable PostgreSQL + `cucsur-reviewer` |
| Web UI / form / Zod change | `cucsur-web` | `cucsur-api` (if contract changes) | `cucsur-reviewer` |
| Mobile UI / SDK / TypeScript fix | `cucsur-mobile` | `cucsur-api` (if contract changes) | `tsc --noEmit` + `cucsur-reviewer` |
| Cross-app feature or refactor | `cucsur-orchestrator` | `cucsur-architect` + owning app agents | `cucsur-qa` + `cucsur-reviewer` |
| Documentation / handoff refresh | `cucsur-docs` | — | Link/path validation |

## 4. Task lifecycle

1. **Discovery:** Verify branch, revision, `git status`, untracked files, `docs/HANDOFF.md`, and the active task in `docs/tasks/README.md`.
2. **Scoping:** State one observable acceptance outcome, affected roles, permitted files, out-of-scope items, and at least one denial/failure case.
3. **Implementation:** Assign one writer per file. Make the smallest vertical slice needed.
4. **Verification:** Run affected unit, integration, E2E, type-check, or build commands on disposable fixtures. Run `git -c core.whitespace=cr-at-eol diff --check`.
5. **Independent review:** Run `cucsur-reviewer` in a separate session. Resolve blocking findings before integration.
6. **Handoff:** Update the owning specification, record historical evidence in `docs/PROJECT_STATUS.md`, and replace `docs/HANDOFF.md` with one concise checkpoint.

## 5. Choosing an execution mode

| Mode | When to use | Notes |
| --- | --- | --- |
| **Ordinary session** | Small, single-domain tasks (1–3 files, clear fix, doc update). | Lowest cost and latency. Default choice. |
| **Subagents (`invoke_subagent`)** | Focused parallel research, isolated QA run, or read-only review without polluting main context. | Keep subagent briefs specific with clear completion criteria. |
| **`/boost`** | Complex debugging, security/timing analysis, or multi-perspective design requiring deeper verification. | Higher token/quota usage; reserve for hard tasks. |
| **`/swarm`** | Explicit user-requested swarm of coordinated workers on a shared board. | Use only when explicitly invoked by the user. |
| **`/teamwork`** | Large multi-module initiatives that justify multiple autonomous agents working in parallel. | Requires clear file ownership and maintainer oversight. |

## 6. Supported activation and invocation examples

List discovered agents in the current workspace:

```powershell
agy agents
```

Launch a session with a specific custom agent:

```powershell
agy --agent cucsur-orchestrator
agy --agent cucsur-api
agy --agent cucsur-reviewer
```

Run a non-interactive read-only check with a specific agent:

```powershell
agy --agent cucsur-reviewer --print "Inspect git status and summarize pending changes without editing files."
```

## 7. Independent review requirements

Independent review is mandatory for changes touching:
- Authentication, authorization, RBAC, session/token lifecycle, or Socket.IO/Web Push delivery.
- Database schemas, migrations, or audit-history retention.
- Deployment, CI/CD, permissions, or production configuration.
- Cross-app contracts or evidence handling.

The reviewer must inspect the actual diff and reproduce or verify command evidence directly, report findings with severity, file path, user impact, and required regression test, and return either **Approved** or **Changes requested**.

## 8. File ownership and conflict prevention

- Before delegating parallel edits, write an explicit table mapping each file/directory to exactly one writer.
- Avoid concurrent Nuxt builds (`apps/web`) because they can race on temporary build directories.
- Run database migrations only against disposable PostgreSQL containers created for the task and remove them afterward.
- Never overwrite unrelated dirty files; inspect `git diff` before staging or recommending changes.

## 9. Verification and acceptance gates

| Area | Minimum gate |
| --- | --- |
| API unit tests | `pnpm test --force` (or targeted Jest suite during iteration) |
| API E2E / DB | Clean disposable PostgreSQL 16 + all migrations + `pnpm test:e2e` |
| Mobile TypeScript | `pnpm --filter reportes-mobile exec tsc --noEmit` (zero diagnostics) |
| Web build / schemas | Relevant schema checks and sequential web build when web files change |
| Whitespace / diff | `git -c core.whitespace=cr-at-eol diff --check` |

Mark any unrun check explicitly as **skipped** or **unverified** (for example, physical Android/iOS device testing or hosted CI runs).

## 10. Quota-conscious execution strategies

- Start in an **ordinary session** for small tasks instead of spinning up subagents.
- Batch independent file reads and checks into fewer turns.
- Keep `cucsur-architect`, `cucsur-security`, and `cucsur-reviewer` read-only and scoped to the changed files.
- Omit hard-coded `model` overrides in `.agents/agents/*.md` so agents inherit the session's active model and plan availability.
- Use `/compact` if a long session accumulates unnecessary context; prefer starting a fresh chat per task boundary using `docs/HANDOFF.md`.

## 11. Recovery from interrupted sessions

1. Check `git status -sb`, `git rev-parse --short HEAD`, and `git diff --stat`.
2. Read `docs/HANDOFF.md` and the active task document under `docs/tasks/`.
3. Verify which edits are complete, partial, or unrelated; do not revert partial work blindly.
4. Re-run the smallest failing verification check before continuing implementation.
5. Update `docs/HANDOFF.md` once the task reaches a clean checkpoint.

## 12. Handoff between Codex and Antigravity

Both Codex and Antigravity share `AGENTS.md`, `docs/PROMPT_CONVENTIONS.md`, and `docs/HANDOFF.md`.
- Always use the same brief format from `docs/PROMPT_CONVENTIONS.md`.
- Keep `docs/HANDOFF.md` concise and self-contained with: active task ID, branch/revision, pending local edits, verified evidence links, open items, next action, and a ready-to-use English prompt.
- Never assume the other tool remembers chat history; ground every handoff in repository state.

## 13. Human approval boundaries

Always pause and ask the maintainer before:
- Committing, pushing, merging, rebasing, or opening/publishing releases.
- Deleting files, resetting Git state, or altering unrelated uncommitted changes.
- Running commands against production databases, servers, or real user/student data.
- Upgrading major framework versions (Expo, React Native, Nuxt, NestJS, Prisma, ESLint).
- Resolving ambiguous campus policy decisions (e.g., SLA calendars, urgent incident channels, retention rules).

## 14. Reusable prompts

### Resume implementation slice (single writer)
```text
Task: <TASK-ID> — <short outcome>
Read AGENTS.md, docs/HANDOFF.md, docs/MULTI_AGENT_WORKFLOW.md and the linked task doc.
Verify git status, branch, revision and untracked files before editing.
Own only: <permitted files>. Preserve all unrelated local changes.
Implement the slice, add/update deterministic regression tests (including one denial/failure case) using disposable fixtures, run relevant checks, and report exact commands, results, skipped checks and risks.
Do not commit, push, merge or deploy.
```

### Independent review (`cucsur-reviewer`)
```text
Review <TASK-ID> independently.
Read AGENTS.md, docs/HANDOFF.md, docs/DEVELOPMENT_STANDARDS.md and the linked task/audit doc.
Inspect the actual diff and reproduce relevant verification checks against disposable fixtures.
Do not modify application source code.
Report verdict (Approved or Changes requested), findings by severity with file path/line, user impact, required regression test, and skipped/unverified checks.
```

### Documentation / handoff refresh (`cucsur-docs`)
```text
Refresh handoff after <TASK-ID>.
Read AGENTS.md, docs/PROMPT_CONVENTIONS.md, docs/HANDOFF.md and docs/PROJECT_STATUS.md.
Record verified evidence and skipped checks accurately, verify all relative links, and replace docs/HANDOFF.md with one concise checkpoint and a ready-to-use next-session prompt.
Do not modify application source code.
```
