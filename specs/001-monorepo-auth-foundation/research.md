# Research: Monorepo Auth Foundation

**Feature**: `specs/001-monorepo-auth-foundation/spec.md`
**Constitution**: `.specify/memory/constitution.md` v2.3.0
**Date**: 2026-11-28

## Research Summary

No unresolved NEEDS CLARIFICATION items remain. All technology choices below
come from the feature specification and constitution; exact package patch
versions are pinned in the lockfile during implementation and do not affect
architecture.

## 1. Client FSD And OOP Service Layer

**Decision**: Use `apps/web/src/{shared,entities,features,widgets,app}` and
`apps/mobile/src/{shared,entities,features,widgets,screens}`. `app/` and
`screens/` are the presentation slice. Imports flow one way:
`shared -> entities -> features -> widgets -> pages/screens`.

**Rationale**: This satisfies Principle X and keeps transport, domain mapping
and UI binding separate. Platform-specific code stays app-local while pure
contracts live in `packages/shared`.

**Alternatives considered**:
- Component-local `fetch` calls: rejected because UI would mix network and
  business logic.
- Separate duplicated clients and DTOs per app: rejected by DRY and Principle I.
- Runtime `if (web)` branching in one generic client: rejected in favor of a
  session Strategy.

## 2. HTTP Client And Session Strategy

**Decision**: Define `IHttpClient`, base DTOs, Zod schemas, error codes and
pure mappers in `packages/shared`. Each app implements an OOP `HttpClient`
with ordered interceptors and a `SessionTransportStrategy`. Web uses
`CookieTransport` with `credentials: include` and CSRF protection; mobile uses
`HeaderTransport` with secure storage and `X-Session-Id`/`Bearer`. Responses
are validated against shared schemas and mapped to a client-side `ApiError`
holding only the server `code`, context and localized `message`.

**Rationale**: One contract with platform-specific strategies fulfills the
hybrid session requirement without duplicating auth semantics or storing error
dictionaries on clients.

**Alternatives considered**:
- JWT access/refresh tokens: forbidden by Principle V.
- JavaScript-readable cookies: forbidden by the HttpOnly requirement.
- Throwing raw network errors into components: rejected because it leaks
  transport details and bypasses localization.

## 3. Backend Persistence

**Decision**: Use TypeORM exclusively. Each domain module owns separate files
for domain entities, TypeORM schemas, repositories, migrations, subscribers
and mappers. Domain models carry no decorators or ORM imports. Migrations are
versioned `up`/`down` files tested on a clean database; schema sync is not
used. Money fields use integer minor units plus currency.

**Rationale**: Inward dependencies and explicit mappers enforce Clean
Architecture and make business rules testable without PostgreSQL.

**Alternatives considered**:
- Prisma or other ORMs: forbidden by Principle II.
- Decorating domain entities with TypeORM metadata: rejected because it couples
  domain to infrastructure.
- A shared persistence schema across modules: rejected by domain isolation.

## 4. Redis Sessions And Hybrid Transport

**Decision**: Store sessions as Redis records with TTL, user binding,
expiry/activity timestamps and device metadata. One Application extraction
strategy accepts either an HttpOnly cookie plus CSRF token for web or a
session header for mobile. Revocation removes the Redis record, so the next
request fails immediately.

**Rationale**: Centralized server-side state provides immediate revocation and
device management for both clients.

**Alternatives considered**:
- Database-backed sessions: rejected; Redis is mandated by Principle V.
- Per-client extraction logic: rejected; duplicates security semantics.

## 5. Typed Errors And Localization

**Decision**: Domain and Application throw typed `AppError`/`DomainError`
subclasses containing a stable code and typed context only. One Presentation
filter resolves locale from profile/session, then `Accept-Language`, then the
configured default (English), maps codes to HTTP statuses and inserts messages
from RU/EN dictionaries. Unexpected technical errors return a standard
localized message while full sanitized details go to structured logs and the
Sentry-compatible tracker.

**Rationale**: Stable codes keep business logic transport-agnostic and one
server-side dictionary prevents client duplication.

**Alternatives considered**:
- HTTP exceptions in Domain/Application: rejected by Clean Architecture.
- Client-side dictionaries: rejected by Principle VI.
- Logging raw exception stacks with tokens/session IDs: rejected by Principle III.

## 6. Payments Module And Mock Adapter

**Decision**: Place `payments` in four layers. Domain owns framework-free
`Beneficiary`, `PaymentDeal`, `Money` and status/verification enums.
Application owns use cases plus `IPaymentGatewayPort` and
`IBeneficiaryRegistryPort`. Infrastructure owns separate TypeORM schemas,
repositories, mappers, migrations, subscribers and
`MockPaymentGatewayAdapter`. Deals transition
`CREATED -> HELD -> SPLIT -> PAID`, with `FAILED`/`CANCELLED` terminal states.
Hold/split/payout operations require idempotency keys. The mock adapter is
deterministic, emits one structured event per operation and makes no external
calls.

**Rationale**: Ports keep provider details out of use cases; the mock enables
lifecycle testing before bank integration. Idempotency and integer money
prevent duplicate payouts and rounding errors.

**Alternatives considered**:
- Calling bank SDKs from use cases: rejected by Ports and Adapters.
- Float money values: rejected due to rounding errors.
- In-memory lifecycle state: rejected by the stateless-service constraint.

## 7. Testing Strategy

**Decision**: Use Vitest for unit and contract tests across workspaces,
Supertest for backend HTTP contract tests and Testcontainers for disposable
PostgreSQL/Redis/MinIO integration. Test import-direction rules, mapper
round-trips, error-code uniqueness, RU/EN dictionary completeness, session TTL
and revocation, locale precedence, mock gateway idempotency and structured
logs without secrets.

**Rationale**: One runner keeps workspace scripts simple; container-backed
integration tests reflect the docker-compose local environment without
requiring machine-only services.

**Alternatives considered**:
- Manual-only validation: rejected because SC-004/SC-009-SC-017 require
  repeatable verification.
- Testing only through UI: rejected because domain errors and ports must be
  verified independently.

## 8. Unit Of Work And Post-Commit Effects

**Decision**: Introduce `IUnitOfWork` in the backend core, implemented over a
TypeORM `QueryRunner`. Every state-changing use case opens a transaction,
commits on success and rolls back on any failure. Domain events and cache
invalidations are buffered by the UoW and flushed only after a successful
commit. Application depends on the port; Infrastructure provides the adapter.

**Rationale**: This satisfies Principle XI and prevents partial database state
or stale side effects after rollback. Cross-store session/cache writes are
documented as post-commit actions, with an ADR allowed for retry/outbox needs.

**Alternatives considered**:
- Direct repository `save()` calls: rejected as non-atomic for multi-entity
  changes.
- Decorator-based transactions: rejected because commit/rollback boundaries and
  post-commit hooks become implicit.
- TypeORM `EntityManager.transaction()` without a port: rejected because it
  couples Application to Infrastructure and blocks fake UoW tests.

## 9. Selective Backend Caching

**Decision**: Redis serves sessions and a separate Cache-Aside cache. Only
read-heavy entities and reference data are cached; financial transactions and
deal statuses are never cached. A centralized cache-key registry formats keys,
and Observer-style domain-event subscribers invalidate them after commit.

**Rationale**: Principle XII requires fresh authoritative money/status data
while still allowing read scaling. Central keys and event-driven invalidation
avoid scattered manual deletes.

**Alternatives considered**:
- Cache-all reads: rejected due to stale money/status risk.
- TTL-only invalidation: rejected due to stale windows.
- Write-through repository caching: rejected because it couples persistence
  writes to cache logic and duplicates keys.

## 10. Client Query Cache And Forms

**Decision**: Use TanStack Query as the only server-state/cache mechanism in
both clients, with a typed `QueryKeyFactory` in `shared/query` and mandatory
invalidation after every mutation. All forms use React Hook Form with
`zodResolver` and schemas from `packages/shared`. Web uses shadcn/ui fields;
mobile uses shared schemas with platform-native inputs.

**Rationale**: Principles XII and XIII require one typed invalidation path and
one validation source. Server `message` remains the only localized error text.

**Alternatives considered**:
- `useState`/`useEffect` or custom stores for server state: rejected as ad-hoc
  caches and direct network-to-state writes.
- Local form schemas: rejected by DRY and Principle I.
- Manual validation: rejected because it drifts from shared Zod contracts.
