# CUCSur contributor instructions

Codex and Antigravity share these rules. Discuss decisions in Spanish. Write code, technical docs and prompts in English. Keep campus UI and academic deliverables in Spanish.

For a fresh session, read [the handoff](docs/HANDOFF.md) and verify its Git assumptions. Follow the user's current task. At a task boundary, refresh the handoff using [the session checklist](docs/PROMPT_CONVENTIONS.md).

1. Read docs/PROJECT_CONTEXT.md, docs/PROJECT_STATUS.md and the active entry in docs/tasks/README.md. Check git status and inspect applicable app instructions and notes.
2. Work on one acceptance outcome per short branch from current main. Use feat/, fix/, docs/ or chore/ plus the task ID and outcome. Follow the publication checks in docs/DEVELOPMENT_STANDARDS.md. Preserve unrelated edits. Read docs/product/REPORTING.md before changing permissions or workflows.
3. Use root pnpm and Turbo. Never commit local planning material, student records, credentials, uploads or database volumes. Avoid editing generated files.
4. Verify affected behavior and record exact commands, failures and gaps. Update the owning document with behavior changes. Leave publication, production operations and merges to the maintainer unless authorized.
5. The agent finishing a task owns the [next task handoff](docs/DEVELOPMENT_STANDARDS.md#task-handoff). Reuse the current brief for remaining slices. At the final slice, prepare or refresh the next eligible brief using the [template](docs/tasks/TEMPLATE.md), link it from the tracker and handoff, and stop before implementing it. Verify integration before marking Done.

For mobile, consult the existing Expo version guidance and app design notes before coding. For web design, read apps/web/DESIGN.md and the current styles.
