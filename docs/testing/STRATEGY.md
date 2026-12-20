# Verification strategy

Use synthetic accounts and a disposable database. Block test setup when the configured database is shared with production. Keep each scenario independent and reset fixtures between runs.

| Layer | Pilot checks |
| --- | --- |
| Unit | Jest with fixed time for SLA boundaries, DTO validation, role checks, invalid transitions and notification failures |
| Integration | Nest with real PostgreSQL migrations and Supertest. Assert HTTP response, persisted state and history together. Exercise concurrent approvals and failed writes |
| Web E2E | Playwright with separate contexts for member, head, manager and technician. Use real API calls and verify state after reload |
| Mobile | Test each role on a device, including denied camera permission, network recovery and expired sessions |

## Release scenarios

1. Create a fault in department A. Deny a head of B, approve as head of A, assign, start, log work, resolve, reopen with reason, resolve and close. Confirm member history and evidence access.
2. Request water. Verify direct arrival in the manager queue and absence from approval. Assign and complete. Verify an unrelated member cannot fetch the record.
3. Advance a controlled clock past a weekend deadline. Trigger the scheduler twice. Expect one approval and one history entry.

Run pnpm test for existing units. The current pnpm test:e2e targets a greeting smoke test. Align its module aliases and bootstrap with the API before expanding it. Planned CI runs unit and database checks before browser tests. Preserve redacted traces for failures and record device, revision and result for manual checks.
