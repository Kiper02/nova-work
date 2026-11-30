<!--
Sync Impact Report
- Version change: 3.1.0 -> 3.2.0
- Modified principles:
  - I. Monorepo With Verified Backend Layout -> I. Monorepo With MST-Aligned Domain Layout
  - XIV. File Organization And Public Modules -> XIV. File Organization And MST-Aligned Domain Modules
- Modified sections:
  - Additional Constraints (domain layout review clarified)
- Added guidance:
  - Domain contexts grouped by subfolders: aggregates, entities, value-objects, enums, events, observers, exceptions, repositories, services, dto
  - One exported class per file inside those subfolders; sibling *.types.ts/*.constants.ts allowed; no helper/util/function-bag files
- Removed sections: none
- Follow-up TODOs: migrate existing flat core/domain files to subfolder layout
- Templates/commands: runtime-read; not modified in this amendment
- Scratch report for human review; remove before committing the amendment.
-->

# Nova Work Constitution

## Core Principles

### I. Monorepo With MST-Aligned Domain Layout

All applications MUST live in a pnpm workspace orchestrated by Turborepo:
`apps/backend`, `apps/web`, `apps/mobile` and `packages/shared`. Shared DTOs,
Zod schemas, interfaces and constants MUST be defined only in `packages/shared`.
Every payload crossing an app boundary MUST be validated with those schemas;
duplicate contract definitions MUST NOT exist.

`apps/backend/src` MUST use the following lower-case layered DDD / Clean
Architecture structure. Layers sit at the top; domain contexts live inside
`core/domain/<EntityName>/` and MUST be grouped by responsibility subfolders,
aligned with the MST domain style.

```text
apps/backend/src/
├── core/
│   ├── domain/
│   │   └── <EntityName>/
│   │       ├── aggregates/        # aggregate roots/composition objects
│   │       ├── entities/          # domain entities, one class per file
│   │       ├── value-objects/     # immutable value objects
│   │       ├── enums/             # domain enums/constants-as-enums
│   │       ├── events/            # domain events/factories
│   │       ├── observers/         # domain observers/subscribers contracts
│   │       ├── exceptions/        # domain/application exceptions for context
│   │       ├── repositories/      # domain repository contracts/interfaces
│   │       ├── services/          # domain services/policies
│   │       └── dto/               # domain DTOs where needed
│   ├── ports/                     # external system ports (DI boundaries)
│   └── use-cases/
│       └── <EntityName>/
├── infrastructure/
│   ├── bootstrap/
│   ├── config/
│   ├── infrastructure.module.ts
│   └── adapters/
│       ├── cache/
│       ├── database/
│       │   ├── dispatchers/
│       │   ├── entities/
│       │   ├── mappers/
│       │   ├── migrations/
│       │   ├── repositories/
│       │   ├── schemas/
│       │   ├── subscribers/
│       │   └── unit-of-work/
│       ├── logging/
│       ├── oauth/
│       ├── password/
│       ├── payment/
│       ├── redis/
│       ├── sentry/
│       └── storage/
├── presentation/
│   ├── http/
│   │   ├── controllers/
│   │   ├── decorators/
│   │   ├── dto/<domain>/
│   │   ├── filters/
│   │   ├── request.ts
│   │   └── session.helper.ts
│   ├── locales/
│   ├── mappers/
│   └── utils/
├── modules/
├── app.module.ts
└── main.ts
```

Domain files MUST be placed in the appropriate subfolder; flat files directly
under `core/domain/<EntityName>/` are NOT allowed except temporary migration
barrels explicitly approved during refactor. Every directory under
`infrastructure/adapters/` MUST group files by capability.
`infrastructure/adapters/database/` MUST contain only directories;
implementation files MUST NOT be placed at that directory level. Other adapter
directories MUST NOT contain loose implementation files at their root.

Rationale: one shared contract source prevents drift between the backend and
both clients, while MST-aligned domain grouping makes each domain context
predictable and reviewable.

### II. Core Isolation And Dependency Inversion

Code inside `core/` MUST NOT import anything from `infrastructure/`,
`presentation/`, `@nestjs/*` or `typeorm`. All dependencies on external systems
MUST be inverted through interfaces in `core/ports/` and bound through DI in
`modules/`. Domain code MUST remain framework-free and testable without a
database, HTTP server or cloud SDK.

Use cases in `core/use-cases/<EntityName>/` MUST depend only on domain entities,
domain contracts and `core/ports/`. Infrastructure MUST implement those ports
and MUST NOT redefine business rules. Presentation MUST translate incoming
requests and outgoing responses without owning business logic.

PostgreSQL access MUST use TypeORM exclusively; Prisma and other ORMs MUST NOT
be used. TypeORM entities, mappers, repositories, subscribers and migrations
MUST be separate files under `infrastructure/adapters/database/` and grouped by
domain. Domain models MUST be kept separate from TypeORM entities and converted
through explicit mappers.

OOP with SOLID and GoF patterns (Strategy, Observer/EventEmitter, Factory,
Decorator) MUST be used where they reduce coupling; each non-obvious pattern
choice MUST be documented. Rationale: inward dependencies and explicit DI keep
business rules independent of frameworks, storage and delivery mechanisms.

### III. Observable, Failure-Resilient Runtime

Logging MUST implement Observer/Pub-Sub with interchangeable transports:
console for development, Axiom for centralized logs and batched S3 export.
Log records MUST be structured and MUST NOT contain secrets, tokens or session
identifiers.
A global exception filter MUST catch unhandled and critical errors and forward
them to a Sentry-compatible SDK configured for Sentry or self-hosted
GlitchTip. Unexpected technical failures MUST be masked to clients and MUST be
logged in full through these channels as defined in Principle VI.
Rationale: uniform observability makes incidents diagnosable across
all deployment targets without embedding vendor code in business logic.

### IV. Stateless Services And Abstracted Storage

Services MUST remain stateless (12-Factor): all state surviving restarts lives
in PostgreSQL, Redis or S3-compatible storage for k3s deployment. Every static
asset and uploaded file operation MUST go through an S3-compatible storage
abstraction; local development MUST use MinIO with automatic bucket creation.
`docker-compose` MUST provision PostgreSQL, Redis, MinIO and any other local
dependency. Rationale: stateless processes scale and roll out safely in
Kubernetes, while one storage abstraction keeps local and production behavior
equivalent.

### V. Client Architecture And Unified Session Auth

`apps/web` MUST use Next.js App Router, Tailwind CSS and shadcn/ui components
only, structured by Feature-Sliced Design as defined in Principle X and
independent of final visual design. `apps/mobile` MUST use Expo and TypeScript.
Authentication MUST be server-side and session-based with session records in
Redis; JWT access
and refresh tokens MUST NOT be used. Web sessions MUST be transported in an
HttpOnly Cookie; mobile sessions MUST be transported in a request header
(`Bearer` or `X-Session-Id`). Session extraction MUST go through one shared
Strategy/Adapter interface so both clients and the backend use identical
semantics. The auth domain MUST support listing active devices and revoking
any individual session. Rationale: central session state enables immediate
revocation and device-level control, while one extraction abstraction keeps
platform differences out of business logic.

### VI. Typed Errors And Localized Responses

Domain and Application layers MUST use strictly typed error classes derived
from a base `AppError`/`DomainError`. Each error MUST carry a stable code such
as `AUTH.INVALID_CREDENTIALS` and contextual parameters, and MUST NOT carry
HTTP statuses or human-readable message text. The Presentation layer MUST use
one global exception filter that selects the language in this order: user
profile or session preference, request `Accept-Language`, default language.
The filter MUST map error codes to HTTP statuses and insert messages from a
single server-side localization dictionary. Unexpected infrastructure or
system failures MUST be masked to clients with a standard localized message
while full details go to the logger and the error tracker. Clients MUST NOT
store backend error dictionaries; they MUST display the ready `message` field
from the standard API response, including web toasts and mobile alerts.
Rationale: stable codes keep business logic transport-agnostic, while one
translation point gives every client consistent localized messages without
duplicating language data.

### IX. Payments And Settlements

Settlement logic MUST be built around a nominal account, deals with holding
and splitting of payments, and beneficiaries who receive payouts as
individuals, self-employed persons, sole proprietors or legal entities.
Payment Domain and Use Cases MUST depend only on abstract ports such as
`IPaymentGatewayPort` and `IBeneficiaryRegistryPort` and on their own domain
entities; they MUST NOT import bank or gateway specifics. Infrastructure MUST
provide a mock payment gateway adapter for initial development and local
environments so deal and beneficiary lifecycles are testable before a real
bank API is connected. Real providers MUST be added as further adapters
without changing Domain or Application code. Rationale: Ports and Adapters
keep settlement rules independent of any bank, while the mock adapter allows
early end-to-end validation without external dependencies.

### X. Client Layering And Shared Frontend Core

Client applications MUST apply KISS, DRY, SOLID and OOP with conscious use of
GoF patterns (Adapter, Facade, Strategy, Factory, Observer) to prevent
spaghetti code and layer mixing. Both clients MUST follow Feature-Sliced
Design with an isolated business core:

- `shared/`: base HTTP client as an OOP wrapper with interceptors, error
  handling and a Strategy for session injection (Cookie for web, Header for
  mobile); UI kit (shadcn/ui for web) and utilities.
- `entities/`: domain models/classes, DTO-to-Domain mappers and API
  repositories for `User`, `Beneficiary` and `Deal`.
- `features/`: business scenarios and user actions such as authentication,
  session management and deal creation, isolated behind Facades or service
  classes.
- `widgets/` and `pages/` (`app/` or `screens/`): presentation only, with no
  business logic or direct network calls; they bind UI to services and hooks.

Shared business logic, types, Zod schemas, base API client interfaces and
mappers MUST be reused through `packages/shared`. Rationale: strict slices keep
UI independent of transport and domain rules, while one shared core prevents
web and mobile from duplicating the same logic.

### XI. Transactions And Unit Of Work

Every backend use case that changes state MUST run atomically through an
`IUnitOfWork` implementation based on a TypeORM `QueryRunner`. A failed use
case MUST roll back all changes. Domain events and cache invalidation MUST be
dispatched only after a successful commit; no post-commit side effect MAY run
on a rolled-back transaction. Rationale: atomic boundaries prevent partial
domain state and stale notifications or caches after failure.

### XII. Selective Caching And Strict Invalidation

Backend caching MUST use Cache-Aside in Redis only for read-heavy entities and
reference data. Financial transactions and deal statuses MUST NOT be cached.
Backend invalidation MUST be driven by domain-event subscribers using the
Observer pattern and a centralized cache-key registry. Clients MUST use
TanStack Query exclusively for server state and caching, with a strictly typed
`QueryKeyFactory` and mandatory query invalidation after every mutation.
Ad-hoc client caches and direct network-to-state writes MUST NOT be used.
Rationale: selective caching keeps money and status data authoritative while
typed keys and event-driven invalidation prevent stale client and server reads.

### XIII. Unified Form Validation

All forms in `apps/web` (shadcn/ui) and `apps/mobile` MUST use React Hook Form
with Zod through `@hookform/resolvers/zod`. Validation schemas MUST be reused
from `packages/shared`; duplicate local form schemas MUST NOT exist. Server
error messages MUST be displayed from the standard localized API response as
required by Principle VI. Rationale: one validation source keeps client input
rules aligned with backend contracts and removes duplicated form logic.

### XIV. File Organization, MST-Aligned Domain Modules, And OOP

Every backend source file MUST declare at most one exported class. Exported
interfaces and type aliases MUST live in sibling `*.types.ts` files; exported
constants MUST live in `*.constants.ts` files. `*.helpers.ts`, `*.helper.ts`,
`*.utils.ts`, `*.util.ts`, `*.functions.ts`, function-bag modules, and
standalone exported business functions MUST NOT be used. Behavior and
transformations MUST be modeled as class methods, static class methods, domain
services, value objects, factories, or mappers following OOP/SOLID. Barrel and
compatibility files MAY re-export symbols but MUST NOT declare classes,
interfaces, types or implementation logic.

Domain contexts under `core/domain/<EntityName>/` MUST follow the MST-aligned
subfolder layout: `aggregates/`, `entities/`, `value-objects/`, `enums/`,
`events/`, `observers/`, `exceptions/`, `repositories/`, `services/`, `dto/`.
Only files relevant to that responsibility belong in each subfolder. New flat
domain files under the context root MUST NOT be added.

Ports MUST be split into `*.port.ts` files for abstract classes and
`*.port.types.ts` files for contracts. Presentation DTOs MUST live under
`presentation/http/dto/<domain>/<kebab-case-name>.dto.ts`, one class per file.
Presentation mappers MUST be class-based with `toInput`/`toResponse` methods
and MUST live under `presentation/mappers/`, one class per file. Infrastructure
mappers MUST live under `infrastructure/adapters/database/mappers/`. Filters,
locale services and event subscribers MUST keep their types in sibling
`*.types.ts` files.

Rationale: MST-aligned domain folders make context boundaries obvious; OOP class
boundaries keep behavior discoverable and prevent function-bag sprawl.

### XV. Standard Nest Delivery And Paginated Collections

Backend delivery MUST use standard NestJS bootstrap in `main.ts` and root
`AppModule.forRoot(runtime)` composition. Custom route registries, custom
request decorators, custom guards/interceptors and separate Swagger route
modules MUST NOT be introduced. Session extraction and CSRF handling MUST live
in `presentation/http/session.helper.ts`; Swagger MUST be generated from
controllers and DTO decorators at `/docs` and `/docs-json`. The fallback module
MUST be registered last so wildcard routes never shadow API routes.

Every collection endpoint MUST accept validated `page` and `limit` query
parameters through `packages/shared` Zod schemas and backend query DTOs.
`page` MUST be at least 1; `limit` MUST be between 1 and 100; defaults MUST be
1 and 20. Collection responses MUST use the `{ data, meta }` envelope where
`meta` contains `page`, `limit`, `total`, `totalPages`, `hasNext` and
`hasPrev`. Invalid pagination parameters MUST return the standard validation
error envelope from Principle VI.

Pagination domain rules MUST use value objects in `core/domain/Shared/`;
response shaping MUST use `presentation/utils/pagination-formatter.util.ts`.
Rationale: standard Nest wiring removes bespoke delivery machinery, while one
pagination contract keeps clients, Swagger and backend tests aligned.

## Additional Constraints

- TypeScript MUST be strict in every package; `any` and unchecked escapes MUST NOT be used.
- ESLint and Prettier configuration MUST be shared and enforced in CI.
- Reviews MUST verify that no file under `core/` imports `infrastructure/`,
  `presentation/`, `@nestjs/*` or `typeorm`.
- Reviews MUST verify MST-aligned domain subfolders, one exported class per file, no helper/util files,
  sibling type modules, and capability-based adapter directories.
- Unit tests MUST cover application use cases; contract and integration tests
  MUST cover changes to shared schemas and client/backend boundaries.
- Architectural decisions (layer exceptions, pattern choices, infrastructure
  trade-offs) MUST be recorded in ADRs or adjacent explanatory comments.
- Runtime configuration MUST come from environment variables; domain logic
  MUST NOT branch on the deployment environment.

## Development Workflow

- Every spec, plan and task set MUST name the affected app or shared package
  and, for backend work, the affected domain modules and backend layer.
- Local development MUST start from `docker-compose`; machine-only services
  MUST NOT be required.
- Before merge, `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm build`,
  `pnpm test`, `pnpm test:integration` and `pnpm migration:run` MUST pass;
  changes to shared contracts MUST update every consumer in the same change.
- Reviews MUST verify compliance with these principles; deviations MUST carry
  documented rationale and explicit maintainer approval.
- Simpler solutions MUST be preferred unless added complexity is justified by
  extension, testability or an approved architectural decision.

## Governance
This constitution supersedes ad-hoc practices and conflicting local
conventions. Amendments MUST be submitted with rationale, migration impact and
maintainer approval. Versioning follows SemVer: MAJOR for removal or
redefinition of a principle, MINOR for a new or materially expanded section,
PATCH for clarifications and wording fixes. Compliance MUST be reviewed during
spec/plan/task review and every pull request; failed checks block merge.
Runtime guidance MAY live in ADRs or repository docs, but MUST NOT contradict
this document.

**Version**: 3.2.0 | **Ratified**: 2026-11-28 | **Last Amended**: 2026-11-30
