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
