# Implementation Plan: Task and Deal Interactions

**Branch**: `002-task-deal-interactions` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-task-deal-interactions/spec.md`,
resolved by [research.md](./research.md).

## Summary

Extend Nova Work with task publishing, performer responses, two-party
agreements, contextual conversations and personal work views. The user-facing
deal is a separate `Agreement` aggregate, not a payment deal: it records task
and response lineage, final terms, confirmations, completion, cancellation and
immutable status history, while settlement remains unchanged. Shared Zod/DTO
contracts drive both clients; all state changes use the existing Unit of Work;
typed localized errors and post-commit events reuse current infrastructure. No
payment execution, external signing, file attachments or new backend cache keys
are introduced.

## Technical Context

**Language/Version**: TypeScript 5.x in strict mode; Node.js LTS for backend and
workspace tooling. Exact versions remain pinned in `pnpm-lock.yaml`.

**Primary Dependencies**: pnpm, Turborepo, NestJS, TypeORM, Zod, Redis session
store, TanStack Query, React Hook Form with `@hookform/resolvers/zod`, shadcn/ui
for web, Expo for mobile, Vitest, fetch-based contract helpers, Testcontainers
support stubs and Swagger decorators. Existing session, localization, logging
and payment modules are reused without introducing new frameworks.

**Storage**: PostgreSQL through TypeORM only for all new task, response,
agreement, status-event and conversation state. Redis remains limited to
sessions and existing user-profile/locale Cache-Aside entries; no new cache keys
or object-storage buckets are added.

**Testing**: Vitest unit tests for domain rules and use cases; contract tests
through `apps/backend/tests/support/test-app.factory.ts` for HTTP routes, DTO
parsing, pagination and localized errors; integration tests for Unit-of-Work
rollback and post-commit event behavior; client contract tests for shared
schemas and FSD boundary tests for import rules.

**Target Platform**: Docker-based local development on Linux/macOS; stateless
Node.js service for k3s; modern browsers via Next.js App Router; iOS/Android via
Expo.

**Project Type**: Monorepo containing a web service (`apps/backend`), a Next.js
web client (`apps/web`), an Expo mobile client (`apps/mobile`) and a shared
contracts package (`packages/shared`).

**Performance Goals**: Publish a valid task in 2 minutes or less; find a task
and submit a response in 5 minutes or less; confirm a deal and see its status in
3 attempts or fewer; serve personal list pages of 20 items with correct totals
and boundaries; make unauthorized or invalid transitions fail on the first
attempt.

**Constraints**: Four workspaces and one shared contract source; `core/` must
not import `infrastructure/`, `presentation/`, `@nestjs/*` or `typeorm`; all
mutating use cases run through `IUnitOfWork` with events only after commit; no
new Redis cache keys for task/agreement/status/conversation data; no changes to
`PaymentDeal`, payment routes, beneficiaries, gateway ports or payment query
keys; strict typed error codes with RU/EN server messages; one exported class
per backend file with sibling `*.types.ts`, `*.constants.ts` and `*.helpers.ts`;
presentation DTOs under `presentation/http/dto/<domain>/`; standard NestJS
controllers and Swagger at `/docs`; collection endpoints accept validated
`page`/`limit` with the `{ data, meta }` envelope; clients use FSD, shared Zod
schemas with React Hook Form, TanStack Query and typed key invalidation; no
client-side error dictionaries; no direct network calls outside `shared/api`.

**Scale/Scope**: Four workspaces; four new backend domain contexts (`Task`,
`TaskResponse`, `Agreement`, `Conversation`), four new ports, four use-case
groups, four controllers and six new tables; six user stories, 31 functional
requirements and 14 success criteria from the specification. Existing Auth,
Session and PaymentDeal capabilities are dependencies but are not redesigned.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status |
|-----------|------|--------|
| I. Monorepo With Verified Backend Layout | Four workspaces; new DTOs/Zod schemas/constants only in `packages/shared`; layered backend paths | PASS |
| II. Core Isolation And Dependency Inversion | New domains/use cases depend only on domain contracts and `core/ports`; TypeORM entities, mappers and repositories separate | PASS |
| III. Observable, Failure-Resilient Runtime | Identifier-only domain events, structured logging, no secrets or message text in logs | PASS |
| IV. Stateless Services And Abstracted Storage | All new durable state in PostgreSQL; no local state or new buckets | PASS |
| V. Client Architecture And Unified Session Auth | FSD slices on both clients; existing cookie/header session strategies reused | PASS |
| VI. Typed Errors And Localized Responses | New dotted codes in shared/backend dictionaries; localized `message` only from server | PASS |
| IX. Payments And Settlements | Agreement is separate; `PaymentDeal` untouched; optional link is opaque; no gateway calls | PASS |
| X. Client Layering And Shared Frontend Core | `entities`/`features`/`widgets`/`screens` boundaries; shared schemas and query/form infra reused | PASS |
| XI. Transactions And Unit Of Work | Every mutation staged inside `IUnitOfWork`; rollback on failure; events after commit | PASS |
| XII. Selective Caching And Strict Invalidation | No new backend cache keys; financial/status data authoritative; typed client keys with mutation invalidation | PASS |
| XIII. Unified Form Validation | Web/mobile forms use React Hook Form with shared Zod schemas | PASS |
| XIV. File Organization And Public Modules | One class per file; sibling type/constant/helper files; class-based presentation mappers | PASS |
| XV. Standard Nest Delivery And Paginated Collections | Standard controllers/DTOs/Swagger; `page`/`limit` 1-100 default 20; `{ data, meta }` envelope | PASS |
| Additional Constraints | Strict TypeScript, shared lint/format, unit/contract/integration tests, documented decisions | PASS |

**Post-design re-check**: PASS. Research R4 keeps agreement workflows out of
payments; R5 resolves the personal-page-size rule as a client choice without
weakening the API pagination contract; R6-R8 keep status history, response
uniqueness and conversation authorization inside domain/use-case rules; R11
adds no forbidden cache keys. Phase 1 artifacts below introduce no new
violations.

## Project Structure

### Documentation (this feature)

```text
specs/002-task-deal-interactions/
├── plan.md                 # This file
├── research.md             # Phase 0 output
├── data-model.md           # Phase 1 output
├── quickstart.md           # Phase 1 output
├── contracts/              # Phase 1 output
│   ├── tasks-api.md
│   ├── task-responses-api.md
│   ├── agreements-api.md
│   └── conversations-api.md
└── tasks.md                # Phase 2 output (not created by /speckit.plan)
```

### Source Code (repository root)

```text
apps/backend/src/
├── core/
│   ├── domain/
│   │   ├── Shared/
│   │   │   ├── status-event.ts
│   │   │   ├── status-event.types.ts
│   │   │   └── status-event.helpers.ts
│   │   ├── Task/
│   │   │   ├── task.entity.ts
│   │   │   ├── task.entity.types.ts
│   │   │   ├── task.entity.helpers.ts
│   │   │   ├── task-status.constants.ts
│   │   │   ├── task-domain.error.ts
│   │   │   ├── task-events.ts
│   │   │   └── task.service.ts
│   │   ├── TaskResponse/
│   │   │   ├── task-response.entity.ts
│   │   │   ├── task-response.entity.types.ts
│   │   │   ├── task-response.entity.helpers.ts
│   │   │   ├── task-response-status.constants.ts
│   │   │   ├── task-response-domain.error.ts
│   │   │   └── task-response-events.ts
│   │   ├── Agreement/
│   │   │   ├── agreement.entity.ts
│   │   │   ├── agreement.entity.types.ts
│   │   │   ├── agreement.entity.helpers.ts
│   │   │   ├── agreement-status.constants.ts
│   │   │   ├── agreement-domain.error.ts
│   │   │   └── agreement-events.ts
│   │   └── Conversation/
│   │       ├── conversation-message.entity.ts
│   │       ├── conversation-message.entity.types.ts
│   │       ├── conversation-message.entity.helpers.ts
│   │       ├── conversation-target.constants.ts
│   │       └── conversation-domain.error.ts
│   ├── ports/
│   │   ├── task-repository.port.ts
│   │   ├── task-repository.port.types.ts
│   │   ├── task-response-repository.port.ts
│   │   ├── agreement-repository.port.ts
│   │   └── conversation-message-repository.port.ts
│   └── use-cases/
│       ├── task/
│       ├── task-response/
│       ├── agreement/
│       └── conversation/
├── infrastructure/adapters/database/
│   ├── entities/
│   │   ├── task.entity.ts
│   │   ├── task-response.entity.ts
│   │   ├── agreement.entity.ts
│   │   ├── task-status-event.entity.ts
│   │   ├── agreement-status-event.entity.ts
│   │   └── conversation-message.entity.ts
│   ├── schemas/
│   ├── mappers/
│   ├── repositories/
│   ├── subscribers/
│   └── migrations/
│       ├── 20261129120100-create-tasks.ts
│       ├── 20261129120200-create-task-responses.ts
│       ├── 20261129120300-create-agreements.ts
│       ├── 20261129120400-create-task-status-events.ts
│       ├── 20261129120500-create-agreement-status-events.ts
│       └── 20261129120600-create-conversation-messages.ts
├── presentation/
│   ├── http/controllers/
│   │   ├── task.controller.ts
│   │   ├── task-response.controller.ts
│   │   ├── agreement.controller.ts
│   │   └── conversation.controller.ts
│   ├── http/dto/{task/,task-response/,agreement/,conversation/}
│   ├── mappers/{task, task-response, agreement, conversation}.mapper.ts
│   ├── locales/{en,ru}.ts
│   └── utils/pagination-formatter.util.ts
├── modules/
│   ├── task.module.ts
│   ├── task-response.module.ts
│   ├── agreement.module.ts
│   ├── conversation.module.ts
│   └── tokens.ts
├── app.module.ts
└── main.ts

packages/shared/src/
├── constants/index.ts                    # edit: categories, statuses, limits
├── errors/error-codes.ts                 # edit: new stable codes
├── schemas/
│   ├── task.ts
│   ├── task-response.ts
│   ├── agreement.ts
│   ├── conversation.ts
│   └── pagination.ts                     # edit: shared meta/envelope types
├── dto/{task,task-response,agreement,conversation}.ts
└── index.ts

apps/web/src/
├── entities/{task,task-response,agreement}/api/
├── features/{tasks,task-responses,agreements}/api/
├── widgets/{tasks,task-responses,agreements}/ui/
├── shared/query/{query-key.factory.ts,invalidation.ts}
└── app/{tasks,agreements}/...

apps/mobile/src/
├── entities/{task,task-response,agreement}/api/
├── features/{tasks,task-responses,agreements}/api/
├── screens/{tasks,agreements}/...
├── shared/query/{query-key.factory.ts,invalidation.ts}
└── shared/navigation/routes.ts

apps/backend/tests/{unit,contract,integration}/task-deal-*.test.ts
apps/web/tests/contract/task-deal-*.test.ts
apps/mobile/tests/contract/task-deal-*.test.ts
```

**Structure Decision**: Four workspaces remain mandatory. Backend additions
follow the existing lowercase layered tree; new domain contexts use the current
uppercase context folder style with flat files and one exported class per file.
Ports live in `core/ports/`, use cases in `core/use-cases/<context>/`, TypeORM
entities/mappers/repositories/migrations/subscribers under
`infrastructure/adapters/database/`, and controllers/DTOs/mappers under
`presentation/`. Feature modules are imported by `AppModule.forRoot(runtime)`
before the fallback module. Shared DTOs, Zod schemas, constants and error codes
are defined only in `packages/shared`; both clients keep transport, query and
form infrastructure in `shared/` and compose domain services in
`entities/`/`features/` with presentation-only pages, widgets and screens.

### Implementation Sequence

1. Add shared constants, error codes, DTOs and Zod schemas first, including the
   shared pagination meta/envelope types; update `packages/shared/src/index.ts`
   and all consumers in the same change.
2. Add backend domain entities, status constants, value objects, typed errors,
   event factories, ports and use cases. Enforce ownership, uniqueness, allowed
   transitions and two-party confirmations here; keep all state changes inside
   `IUnitOfWork`.
3. Add separate TypeORM entities, schemas, mappers, repositories, subscribers
   and six timestamped migrations. Register migrations and wire repository ports
   in `InfrastructureModule` and new feature modules; do not touch payment
   tables or ports.
4. Add controllers, request/response DTOs, class-based presentation mappers,
   Swagger models, RU/EN error messages and locale mappings. Reuse
   `requireSession`, `PaginationMapper` and `PaginationFormatterUtil`.
5. Add client entity APIs and feature hooks for tasks, responses, agreements
   and conversations; extend both `QueryKeyFactory` and invalidation maps; add
   wireframe pages/screens/widgets using shared Zod schemas with React Hook Form
   and existing error display.
6. Add unit, contract, integration and FSD tests; run the quickstart scenarios
   and the full quality gates before handoff.

## Complexity Tracking

> No constitution violations were identified; no entries are required.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |
