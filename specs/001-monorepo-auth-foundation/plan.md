# Implementation Plan: Monorepo Auth Foundation

**Branch**: `001-monorepo-auth-foundation` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-monorepo-auth-foundation/spec.md`,
amended with TypeORM, localized typed errors, payments, FSD clients, Unit of
Work, selective caching and shared form validation rules.

## Summary

Bootstrap the pnpm/Turborepo monorepo with a stateless NestJS backend, two
clients and one shared contract package. Deliver docker-compose infrastructure,
event-driven logging and storage abstractions, Redis-backed session auth,
localized typed errors, and a payments module isolated by ports with a logging
mock gateway. State changes run through a TypeORM-backed Unit of Work with
post-commit events and selective Redis cache invalidation. Web and mobile use
FSD slices, TanStack Query with typed keys, shared Zod form schemas and
platform-specific session strategies.

## Technical Context

**Language/Version**: TypeScript 5.x in strict mode; Node.js LTS for backend and
workspace tooling. Exact versions are pinned in the lockfile during setup.

**Primary Dependencies**: pnpm, Turborepo, NestJS, TypeORM, Redis client,
S3-compatible SDK for MinIO, Zod, Sentry-compatible SDK, Next.js App Router,
Tailwind CSS, shadcn/ui, Expo, TanStack Query, React Hook Form,
`@hookform/resolvers/zod`, Vitest, Supertest and Testcontainers.

**Storage**: PostgreSQL through TypeORM only; Redis for sessions and selective
Cache-Aside data with a centralized key registry; MinIO with public and private
buckets for files and batched log archives.

**Testing**: Vitest for unit/contract tests, Supertest for HTTP contracts and
Testcontainers for disposable PostgreSQL/Redis/MinIO integration tests.

**Target Platform**: Docker-based local development on Linux/macOS; stateless
Node.js service for k3s; modern browsers for web; iOS/Android via Expo.

**Project Type**: Monorepo containing a web service, a Next.js web client, an
Expo mobile client and a shared contracts package.

**Performance Goals**: Local environment ready in 10 minutes; valid
registration/sign-in visible within 3 seconds; payment use cases reachable in
under 3 seconds in a test harness; revocation effective on the next request.

**Constraints**: No `any`; no JWT/refresh tokens; TypeORM only; per-module file
separation with explicit mappers; all state changes inside `IUnitOfWork` with
post-commit events/invalidation; no caching of financial transactions or deal
statuses; TanStack Query and typed keys are the only client server-state cache;
all forms use React Hook Form + Zod from `packages/shared`; FSD-only layering;
no direct network calls in UI slices; no client-side error dictionaries; no real
bank integration; no secrets, tokens or session IDs in logs.

**Scale/Scope**: Four workspaces; `users`, `auth`, `payments` and `core`
backend areas; 9 user stories, 44 functional requirements and 17 success
criteria from the amended specification.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status |
|-----------|------|--------|
| I. Monorepo With Shared Contracts | Four workspaces and one shared contract source | PASS |
| II. Backend Clean Architecture | Four layers, inward dependencies, TypeORM and mappers | PASS |
| III. Observability | Event-driven logger, transports, masked secret-free logs | PASS |
| IV. Stateless Storage | Stateless services; PostgreSQL/Redis/S3 state | PASS |
| V. Session Auth | Redis sessions, cookie/header transport, no JWT | PASS |
| VI. Typed Errors/i18n | Typed codes, RU/EN dictionaries, locale priority | PASS |
| IX. Payments | Ports and adapters, mock gateway, deal lifecycle | PASS |
| X. Client Layering | FSD slices, OOP services, shared session Strategy | PASS |
| XI. Unit Of Work | QueryRunner transactions; events after commit only | PASS |
| XII. Caching And Invalidation | Selective Cache-Aside, key registry, typed query keys | PASS |
| XIII. Form Validation | React Hook Form + Zod from `packages/shared` | PASS |
| Additional Constraints | Strict TS, ESLint/Prettier, unit tests, ADRs for decisions | PASS |

**Post-design re-check**: PASS. The structure below keeps Domain and
Application free of framework details, places platform code in app-local
`shared/`, and reuses only pure contracts through `packages/shared`. State
changes use the UoW port, invalidation follows committed domain events, and
clients use one typed query/form layer. No new violations were introduced by
Phase 0 or Phase 1 design.

## Project Structure

### Documentation (this feature)

```text
specs/001-monorepo-auth-foundation/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (not created by /speckit.plan)
```

### Source Code (repository root)

```text
apps/backend/src/
├── Core/
│   ├── Domain/
│   │   ├── Shared/{Entities/,Enums/,Events/,Exceptions/,Services/}
│   │   ├── User/{Entities/,Repositories/}
│   │   ├── Auth/{Entities/}
│   │   ├── Session/{Entities/,ValueObjects/}
│   │   ├── Beneficiary/{Entities/}
│   │   └── PaymentDeal/{Entities/,ValueObjects/,Enums/,Events/,Exceptions/,Services/,Observers/}
│   ├── Ports/
│   └── UseCases/
│       ├── Auth/
│       ├── User/
│       ├── Session/
│       ├── Beneficiary/
│       └── PaymentDeal/
├── Infrastructure/
│   ├── Configuration/
│   ├── Persistence/
│   │   ├── Entities/{User,Auth,Payment,Shared}/
│   │   ├── Mappers/
│   │   ├── Repositories/
│   │   ├── Subscribers/
│   │   ├── Migrations/
│   │   └── UnitOfWork/
│   ├── Cache/
│   ├── Session/
│   ├── Storage/
│   ├── Logging/Subscribers/
│   ├── ErrorTracking/
│   └── Gateways/OAuth/
├── Presentation/
│   ├── Http/{Controllers/,Requests/,Responses/,Guards/,Filters/,Interceptors/}
│   └── Locales/{ru,en}.ts
├── Modules/
├── app.module.ts
└── main.ts

apps/backend/tests/{unit/,integration/,contract/,e2e/,support/}

apps/web/src/
├── app/{layout.tsx,login/page.tsx,register/page.tsx}
├── shared/{api/,query/,forms/,ui/,lib/}
├── entities/{user/,beneficiary/,deal/}
├── features/{auth/,sessions/,deals/}
└── widgets/

apps/mobile/src/
├── screens/
├── shared/{api/,query/,forms/,storage/,ui/,lib/}
├── entities/{user/,beneficiary/,deal/}
├── features/{auth/,sessions/,deals/}
└── widgets/

packages/shared/src/
├── dto/
├── schemas/
├── contracts/{http-client.port.ts,session-transport.strategy.ts}
├── mappers/
├── errors/
└── constants/

docker-compose.yml
.env.example
turbo.json
pnpm-workspace.yaml
```

**Structure Decision**: Four workspaces are mandatory. Backend follows strict
layered DDD: `Core/` owns domain entities, domain services, ports and use cases;
`Infrastructure/` implements persistence, cache, session, storage, logging and
gateways; `Presentation/` exposes HTTP controllers, guards, filters, interceptors
and locales; `Modules/` wires implementations through ports in `Core/Ports/`.
`Core/` must not import `Infrastructure/` or `Presentation/`. Clients use FSD
with presentation-only `app/`/`screens/`, app-local transports, typed query keys
and form adapters. Pure contracts and validation schemas live only in
`packages/shared`.

### Implementation Sequence

1. Workspace manifests, `docker-compose.yml`, `.env.example` and Turborepo
   scripts.
2. Backend `Core/`: domain entities/events/errors/services, ports and use cases,
   with no imports from outer layers.
3. Backend `Infrastructure/`: configuration, event-driven logger/subscribers,
   TypeORM-like persistence/mappers/migrations/subscribers, UoW adapter,
   post-commit dispatcher, Redis cache/session adapters, S3 storage adapter,
   tracker and gateways.
4. Backend `Presentation/` and `Modules/`: HTTP controllers, guards, filters,
   interceptors, locales and module wiring; endpoints for auth, users, sessions,
   OAuth2, storage, beneficiaries and payments.
5. Clients: shared HTTP port, platform session strategies, TanStack Query
   providers and `QueryKeyFactory`, mutation invalidation helpers, React Hook
   Form + shared Zod resolvers, entities/features services, UI-kit and wireframe
   screens with toast/alert error display.
6. Validation: unit, contract and integration suites covering commit/rollback,
   no event dispatch on rollback, cache invalidation, query invalidation,
   form/schema parity and the quickstart flow.

## Complexity Tracking

> No constitution violations were identified; no entries are required.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |
