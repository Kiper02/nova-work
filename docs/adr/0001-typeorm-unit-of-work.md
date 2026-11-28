# ADR 0001: TypeORM-Like Unit of Work with Post-Commit Effects

- Status: Accepted
- Date: 2026-11-28
- Related: [Quickstart scenario 8](../../specs/001-monorepo-auth-foundation/quickstart.md#8-unit-of-work-and-post-commit-effects), [transactions contract](../../specs/001-monorepo-auth-foundation/contracts/transactions-cache-forms.md)

## Context

State-changing use cases must keep payment-domain writes consistent and must not
publish domain events or invalidate caches for work that later fails. The backend
uses clean layers: `Core` depends only on ports and domain types, while
persistence frameworks and adapters stay in `Infrastructure`. This repository uses
TypeORM-like persistence artifacts rather than a NestJS application container.

## Decision

- `Core/Ports/UnitOfWorkPort.ts` owns the `IUnitOfWork` contract. Use cases receive
  this port and never import persistence implementations.
- `Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.ts` implements the
  adapter. `run(work)` creates a fresh context that stages reversible write
  operations and buffers `DomainEvent` records in memory.
- Staged operations are applied in order during `work`. If `work` throws, the
  adapter rolls back the applied operations in reverse order, drops the buffered
  events, and rethrows the original error.
- On success, buffered events are forwarded once to an `EventDispatcherPort`
  (normally `Infrastructure/Persistence/PostCommitDispatcher.ts`) after `work`
  completes. The dispatcher isolates handler failures so one subscriber cannot
  block another.
- Cache invalidation subscribers react to dispatched events; they are not called
  from inside the transaction body.

## Consequences

- Failed use cases leave no staged writes, dispatch no events, and cause no cache
  invalidation.
- Side effects happen only after commit, which keeps domain state and observers
  ordered predictably.
- Event delivery is in-process and immediate; it is not a durable outbox and does
  not guarantee delivery across process restarts. A future durable transport
  would replace the dispatcher without changing `Core`.
- Tests can inject a failure between staged writes to assert rollback and the
  absence of post-commit effects.

## Verification

The backend integration suite includes transaction/failure scenarios. Results are
recorded in [validation-report.md](../validation-report.md); no runtime service
checks are claimed here.
