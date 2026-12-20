# Delivery workflow

Keep one active implementation per contributor. Select the highest pilot risk first. Split work larger than a day into independently verifiable outcomes.

1. Record expected behavior, exclusions, affected roles and a failure example. Branch from current main using type/id-short-description.
2. Implement a small vertical slice. Keep migrations reviewable, validate input in the API and cover denial and success. Preserve local formatters.
3. Run affected checks and git diff --check. Update the owning specification and record durable architectural decisions in docs/adr.
4. Get independent review for access, data, migration or deployment changes. Review smaller diffs directly. Resolve blockers before integration.
5. Squash by task using a conventional commit. Link evidence and update status after integration.

Done means acceptance checks passed, documentation agrees with behavior and outstanding risks have an owner.
