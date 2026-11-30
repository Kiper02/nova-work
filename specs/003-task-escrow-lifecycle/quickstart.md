# Quickstart: Task Escrow Lifecycle

## Prerequisites

- Node 24.x, pnpm 10.x, Docker/Compose.
- Repo dependencies installed: `pnpm install`.
- Local infra running: PostgreSQL, Redis, MinIO (per repo docker-compose).
- Environment configured for backend/web/mobile as required by existing project setup.

## Implementation References

- Spec: `specs/003-task-escrow-lifecycle/spec.md`
- Plan: `specs/003-task-escrow-lifecycle/plan.md`
- Research: `specs/003-task-escrow-lifecycle/research.md`
- Data model: `specs/003-task-escrow-lifecycle/data-model.md`
- Contracts: `specs/003-task-escrow-lifecycle/contracts/`

## Local Validation Flow

1. **Start dependencies and app services**
   - Run project-standard dev/bootstrap commands.
   - Ensure migrations apply cleanly on a fresh database.

2. **Create users and beneficiary readiness**
   - Register/login as Customer and Performer.
   - Create and verify performer beneficiary profile through existing beneficiary flow or test fixture.
   - Confirm performer cannot submit proposal before beneficiary readiness.

3. **Task draft/publish**
   - Customer creates task (`DRAFT`) with valid title, description, budget, currency, deadline.
   - Customer publishes task; verify status becomes `OPEN`/Published and task appears in paginated task list.

4. **Proposal submission**
   - Performer submits proposal with message, proposed price, proposed term.
   - Verify duplicate active proposal is rejected.
   - Owner lists proposals and sees expected fields/status.

5. **Selection + escrow hold (atomic)**
   - Owner selects one proposal.
   - Verify: task `IN_PROGRESS`, selected proposal `ACCEPTED`, others `REJECTED`, escrow deal `HELD`.
   - Simulate gateway hold failure; verify no partial state.

6. **Review + completion + release (atomic)**
   - Performer moves task to `REVIEW`.
   - Owner confirms completion.
   - Verify: deal released/split/payout recorded, task `COMPLETED`, task/detail/list views refreshed.
   - Simulate gateway release failure; verify task remains `REVIEW` and deal not partially completed.

7. **List/filter/pagination**
   - Query task list with `page`, `limit`, status/owner/budget/deadline/keyword filters.
   - Verify `{ data, meta }` shape and stable metadata.
   - Verify invalid pagination/filter returns validation error envelope.

## Automated Checks

Run relevant workspace checks after implementation:

```bash
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
pnpm test
pnpm test:integration
pnpm migration:run
```

Feature-focused checks should include contract tests for shared schemas, Swagger path assertions, backend use-case/unit tests for transitions and rollback, and client query invalidation tests where present.

## Expected Outcomes

- No partial state on selection/hold or completion/release failures.
- No gateway/provider secrets in API responses/errors/logs.
- Task and deal status histories record actor and timestamps for committed transitions.
- Clients consume shared contracts and display localized backend error messages.
