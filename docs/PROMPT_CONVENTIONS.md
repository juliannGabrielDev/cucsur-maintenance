# Agent handoff

Use the same brief in Codex and Antigravity. Assign one writer per file.

```text
Task ID and branch
Read AGENTS.md, current status and the linked task.
Outcome and observable example
Affected roles, applications and permitted files
Out of scope
Acceptance checks including one denial or failure
Run relevant checks and report evidence, skipped checks and risks.
Update the owning document. Stop before publishing.
```

For review, reproduce the scenario independently. Report severity, file location, user impact and regression test for each finding.

## Session checklist

- Start a fresh chat for each independently reviewable outcome. Use the task ID and outcome as its title. Split review, fixes and independent verification into separate sessions.
- At the start, check the actual branch, revision, local edits and untracked files. Read the current task and only the linked material needed for it.
- Follow [branch checks](DEVELOPMENT_STANDARDS.md#branches-and-publication). Record the verified remote default and distinguish local commits, pushes and integration.
- At the end, update the owning document and task status. Keep historical verification in PROJECT_STATUS.md with the revision and checks skipped.
- Apply the [task handoff](DEVELOPMENT_STANDARDS.md#task-handoff). Link the remaining slice or prepare the next eligible brief before leaving the final slice. On resumption, verify integration before recording Done.
- Replace the contents of [HANDOFF.md](HANDOFF.md) with one short current checkpoint. Include the next task, branch and revision, pending local changes, evidence links, open decisions, next action and a reusable prompt. Avoid transcripts and credentials.
