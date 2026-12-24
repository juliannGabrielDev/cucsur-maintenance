# Delivery workflow

## Branches and publication

- Keep main as the default integration branch. Before publishing, verify the destination with git remote get-url origin and run git ls-remote --symref origin HEAD refs/heads/main. Expect HEAD to reference refs/heads/main at the same commit. Pause publication on any mismatch.
- For an empty remote, verify the local baseline and publish main first with explicit maintainer approval using git push -u origin main. Verify the remote default before any task push.
- Fetch origin, run git merge --ff-only origin/main while on main and verify both tips match. Preserve divergent work. Create one branch per outcome, for example fix/cucsur-sec-002-a08-staff-access. Check the base before resuming an existing branch.
- After review and publication approval, push the named task branch explicitly and target main in a draft PR. Verify integration on origin/main before retiring a completed branch.

## Acceptance checklist

Keep one active implementation per contributor. Select the highest pilot risk first. Split work larger than a day into independently verifiable outcomes.

1. Record expected behavior, exclusions, affected roles and a failure example. Branch from current main using type/id-short-description.
2. Implement a small vertical slice. Keep migrations reviewable, validate input in the API and cover denial and success. Preserve local formatters.
3. Run affected checks and git diff --check. Update the owning specification and record durable architectural decisions in docs/adr.
4. Get independent review for access, data, migration or deployment changes. Review smaller diffs directly. Resolve blockers before integration.
5. Squash by task using a conventional commit. Link evidence and update status after integration.

Done means acceptance checks passed, documentation agrees with behavior and outstanding risks have an owner.

## Task handoff

Use progressive planning across the project. Keep future outcomes in the [queue](tasks/README.md) or its linked board. Maintain one detailed brief per task in `docs/tasks/<TASK-ID>.md`. The queue or board owns live status, the brief owns acceptance criteria and [project status](PROJECT_STATUS.md) records verification history.

1. **Start.** Check the user's current priority, Git state, dependencies and linked brief. If the selected task lacks a brief, create it from the [template](tasks/TEMPLATE.md) before implementation. Reuse existing briefs and fill missing details without rewriting historical evidence.
2. **Finish a slice.** Record the owner, branch, changed behavior, exact commands, results, skipped checks and risks. Update the tracker, project status and [handoff](HANDOFF.md). Move completed work to Review. If another platform or outcome remains, keep the same ID and brief. Name the next slice and its acceptance check. An integrated slice alone cannot close the parent task.
3. **Prepare the successor.** Before submitting the final slice for review, the finishing agent selects one eligible task using explicit user direction, dependencies and pilot risk. Create or update its brief in the same change and link it in the tracker and handoff. Verify scope, exclusions, owner, affected roles, dependencies, success and failure examples, and regression checks before marking Ready. Record unresolved prerequisites as Planned or Blocked. Preparation does not activate the task or authorize its implementation.
4. **Handle gaps.** If work is blocked, record the cause, owner and next check. An independent task may proceed when eligible. If no successor is known, record the pending decision or end of the queue. Do not invent work to fill the template.
5. **Confirm integration.** The next agent checks the merged PR against current origin/main, including squash merges. Record the PR, integrated revision and verification in the next tracked update. Mark Done only after integration, acceptance and review are verified. Recheck the prepared brief against current main before starting a new short branch. Keep pending or failed checks visible and reopen regressions.

Follow the [session checklist](PROMPT_CONVENTIONS.md#session-checklist) for the reusable prompt. A handoff never grants publication, deployment or merge permission.
