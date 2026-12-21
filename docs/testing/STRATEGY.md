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

## Local execution

Run pnpm test for units. For pnpm test:e2e provide an isolated local PostgreSQL database named cucsur_test and a disposable JWT_SECRET. Use a loopback DATABASE_URL without query parameters. Verify the target before running pnpm --filter reportes-backend exec prisma migrate deploy. The root E2E command builds the API and runs the compiled application with Supertest. Dispose of the test database after the run. Fixtures use unique identifiers.

The suite covers registration, department visibility, the fault and service paths through closure, invitation administration, and evidence ownership, download permissions and retention. The workflow in .github/workflows/pilot.yml provisions a temporary database. Browser automation, physical devices and the weekend scenario are separate work items.
