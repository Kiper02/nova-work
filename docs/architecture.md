# Architecture

This document describes the implemented backend structure and its boundaries.
It complements [setup and operations in README.md](../README.md), the
[implementation plan](../specs/001-monorepo-auth-foundation/plan.md), and the
decision records in [docs/adr](./adr/).

## Workspace Layout

```text
apps/backend/src/
  Core/          Domain entities, value objects, events, ports, use cases
  Infrastructure/ Adapters: persistence, cache, sessions, storage, gateways,
                 logging, error tracking, configuration
  Presentation/  HTTP controllers, guards, filters, locales
  Modules/       Composition/wiring and AppContext
apps/web/        Next.js web client (FSD layers, HttpOnly cookie + CSRF)
apps/mobile/     Expo client (session header + secure storage)
packages/shared/ DTOs, Zod schemas, error codes, transport constants
```

The backend is a TypeScript monorepo service using `node:http`-compatible
adapters. NestJS is not installed and is not a runtime dependency.

## Dependency Rule

`Core` is the innermost layer and must not import `Infrastructure`,
`Presentation`, NestJS, or TypeORM. It defines domain types and ports; use cases
depend only on those ports.

- `Core/Domain`: entities, value objects, events, errors, and domain services.
- `Core/Ports`: interfaces for persistence, sessions, cache, logging, gateways,
  and HTTP session extraction.
- `Core/UseCases`: application workflows that orchestrate domain objects through
  ports.
- `Infrastructure`: adapter implementations of `Core` ports, including
  TypeORM-like schemas, mappers, repositories, migrations, Redis-like cache and
  session stores, S3-compatible storage, logging subscribers, and the mock
  payment gateway.
- `Presentation`: HTTP route/controller adapters, guards, exception filter,
  locale resolver, and localized messages. Framework/transport concerns stop
  here.
- `Modules`: the only wiring layer. `AppContext` collects config, routes, logger,
  localization, dispatcher, unit of work, and session store; modules register
  adapters and use cases into that context.

`src/main.ts` is the composition root. It loads configuration, creates the
server and shared services, registers modules, and delegates incoming requests
to `Presentation/Http/RouteRegistry.ts`.

## Request Flow

1. `node:http` invokes the request handler in `main.ts`; a correlation ID is
   generated and request headers/cookies/body are normalized into an HTTP-like
   request.
2. `RouteRegistry` matches the method and path to a `Presentation` controller.
3. Guards resolve the session through `SessionExtractorPort`, enforce
   authorization/ownership and CSRF where applicable, and pass a transport-neutral
   context to the controller.
4. Controllers call `Core` use cases. State changes run inside `IUnitOfWork`.
5. On success, the unit of work commits and dispatches buffered domain events via
   `PostCommitDispatcher`. On failure, staged writes are rolled back and events
   are dropped.
6. Responses are serialized by controllers. Failures are converted by
   `GlobalExceptionFilter` into the shared localized error envelope with a
   correlation ID.

See [ADR 0001](./adr/0001-typeorm-unit-of-work.md) for transaction semantics.

## Cross-Cutting Design

- **Sessions**: web uses an HttpOnly, SameSite cookie plus a derived CSRF token;
  mobile uses a dedicated header stored in platform secure storage. See
  [ADR 0002](./adr/0002-session-transport-strategy.md).
- **Caching**: allowlisted user/reference keys only, with TTL and committed-event
  invalidation. Deals, splits, operations, money, statuses, and session records
  are excluded. See [ADR 0003](./adr/0003-selective-caching.md).
- **Payments**: use cases depend on `PaymentGatewayPort`; the local adapter emits
  structured log events, enforces idempotency locally, and makes no network
  calls. See [ADR 0004](./adr/0004-mock-payment-gateway.md).
- **Storage**: file access goes through `StoragePort`/`StorageService`; see
  [storage.md](./storage.md).
- **Observability**: structured `LogEvent` records, redaction, subscribers, and
  error tracking; see [observability.md](./observability.md).
- **Localization**: message selection prefers profile locale, session locale,
  `Accept-Language`, then `DEFAULT_LOCALE`. Clients render the server `message`
  directly and keep no local error dictionary.

## Client Boundaries

`packages/shared` owns DTOs, Zod schemas, error codes, and transport constants
used by both clients. Web and mobile feature code validates forms with the shared
schemas and invalidates typed `QueryKeyFactory` families after successful
mutations; raw network responses are not written directly into query state.
Transport-specific session handling stays in each client's HTTP layer.

## Operations and Validation

Local setup (environment template, Docker Compose, migrations, and dev servers)
is documented in [README.md](../README.md). The validation guide is
[quickstart.md](../specs/001-monorepo-auth-foundation/quickstart.md), and
reported automated gate results are in [validation-report.md](./validation-report.md).
