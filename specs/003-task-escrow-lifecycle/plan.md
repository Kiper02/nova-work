# Implementation Plan: Task Escrow Lifecycle

**Branch**: `003-task-escrow-lifecycle` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-task-escrow-lifecycle/spec.md`

## Summary

Implement the core marketplace escrow flow: customer drafts/publishes tasks, verified-beneficiary performers submit proposals, customer selects one proposal with atomic task/proposal/deal hold, performer submits review and customer completes with atomic escrow release/split and cache refresh. The design extends existing Task/TaskResponse/Agreement/Payment domains, reuses shared Zod contracts, and preserves constitution constraints (core isolation, UoW, typed localized errors, standard Nest delivery, selective caching).

## Technical Context

**Language/Version**: TypeScript 5.x, Node.js 24.x, pnpm workspace  
**Primary Dependencies**: NestJS 10, TypeORM 0.3, Zod, React 19/Next.js 16, Expo/React Native, TanStack Query, React Hook Form  
**Storage**: PostgreSQL (TypeORM, migrations, separate domain entities/mappers), Redis (sessions/selective cache), S3-compatible/MinIO (files)  
**Testing**: Vitest (unit/contract/integration), Supertest/Nest test app, Swagger contract tests; workspace lint/typecheck/format/build gates  
**Target Platform**: Linux server backend, web browser (Next.js), mobile (Expo)  
**Project Type**: Monorepo web service + web client + mobile client + shared package  
**Performance Goals**: Filtered task list first page <2s p95 in expected range; no partial state on atomic selection/completion failures  
**Constraints**: Core isolation; IUnitOfWork for state-changing use cases; domain events/cache invalidation after commit; no financial deal status caching; localized typed errors; no gateway secrets in responses/logs; pagination `{data,meta}` with `page>=1`, `1<=limit<=100`  
**Scale/Scope**: Extend existing marketplace/payment modules; additive migrations for task/proposal/deal lifecycle; new/updated endpoints across backend/shared/web/mobile

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status | Notes |
|-----------|------|--------|-------|
| I. Monorepo layout | Shared contracts in `packages/shared`; backend layering respected | PASS | Changes planned in shared, backend core/infrastructure/presentation/modules, web/mobile slices. |
| II. Core isolation & DI | `core/` no Nest/TypeORM/infra imports; ports for gateway/repos/UoW | PASS | New/updated use cases depend on ports; mock gateway remains adapter. |
| III. Observability | Structured logs, no secrets, unexpected errors masked | PASS | Gateway logs redacted; global error filter remains source of client messages. |
| IV. Stateless/storage | No process-local business state required for correctness | PASS | DB/Redis/S3 only; mock gateway idempotency reconciled through persisted records. |
| V. Unified session auth | Session strategy/adapter, cookie/header transport | PASS | All new endpoints require existing session auth guards/helpers. |
| VI. Typed localized errors | Stable error codes, no client dictionaries | PASS | Add shared/backend codes and locale mappings. |
| IX. Payments/settlements | Nominal account, hold/split, beneficiary types, mock gateway | PASS | Escrow uses PaymentDeal + MockPaymentGatewayPort/IPaymentGatewayPort. |
| X. Client layering/FSD | No business logic in pages/screens; shared contracts reused | PASS | Web/mobile use entities/features/widgets/screens pattern. |
| XI. Transactions/UoW | State-changing use cases atomic; post-commit side effects | PASS | Selection and completion designed as single UoW operations. |
| XII. Selective caching | No caching financial deal statuses; event-driven invalidation | PASS | Task list/detail caches invalidated; deal status read from source. |
| XIII. Unified form validation | RHF + Zod + shared schemas | PASS | Any new forms use shared schemas/resolvers. |
| XIV. File organization | One exported class per file; sibling type/const/helper files | PASS | Plan enforces file conventions for new/changed modules. |
| XV. Standard Nest delivery | Standard Nest controllers/DTOs, pagination envelope | PASS | No custom route registry; list endpoints return `{data,meta}`. |

**Post-design re-check**: PASS. No unjustified violations. Any cache-key expansion for task read models must avoid financial-status keys and be recorded in design/tasks.

## Project Structure

### Documentation (this feature)

```text
specs/003-task-escrow-lifecycle/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── tasks-api.md
│   ├── proposals-api.md
│   └── escrow-api.md
└── tasks.md             # /speckit.tasks output, not created here
```

### Source Code (repository root)

```text
packages/shared/
├── src/constants/
├── src/schemas/
├── src/dto/
└── src/errors/

apps/backend/
├── src/core/domain/
│   ├── Task/
│   ├── TaskResponse/
│   ├── Agreement/
│   ├── Payment/
│   └── Shared/
├── src/core/ports/
├── src/core/use-cases/
│   ├── task/
│   ├── task-response/
│   ├── agreement/
│   └── payment/
├── src/infrastructure/adapters/database/
│   ├── entities/
│   ├── mappers/
│   ├── migrations/
│   ├── repositories/
│   └── subscribers/
├── src/infrastructure/adapters/payment/
├── src/presentation/http/controllers/
├── src/presentation/http/dto/
├── src/presentation/mappers/
└── src/modules/

apps/web/
├── src/entities/
├── src/features/
├── src/widgets/
├── src/pages/ or app/
└── src/shared/

apps/mobile/
├── src/entities/
├── src/features/
├── src/widgets/
├── src/screens/
└── src/shared/

tests/
├── contract/
├── integration/
└── unit/
```

**Structure Decision**: Use the existing pnpm monorepo. Implement domain/use-case/data changes in `apps/backend/src/core` and `apps/backend/src/infrastructure`; expose endpoints through Nest presentation/modules; update shared Zod/DTO/error contracts in `packages/shared`; consume contracts in web/mobile FSD slices.

## Phase 0 Research Output

See [research.md](./research.md). All technical clarifications resolved: status mapping, proposal reuse, escrow deal extension, UoW atomic boundaries, beneficiary readiness, cache invalidation boundaries, contract shape, error/audit strategy, and test strategy.

## Phase 1 Design Output

- [data-model.md](./data-model.md) — entity extensions, validation, transitions, relationships, migration notes.
- [contracts/tasks-api.md](./contracts/tasks-api.md) — task lifecycle endpoints.
- [contracts/proposals-api.md](./contracts/proposals-api.md) — proposal submission/listing/selection endpoint.
- [contracts/escrow-api.md](./contracts/escrow-api.md) — hold/release/deal summary endpoints.
- [quickstart.md](./quickstart.md) — validation scenarios and quality gates.

## Implementation Notes for /speckit.tasks

- Preserve 002 behavior where compatible; add additive migrations and compatibility mapping for existing task statuses.
- Treat proposal selection and completion as critical atomic flows with integration tests proving rollback on gateway failure.
- Update Swagger contract tests and shared schema exports in the same change.
- Do not cache PaymentDeal/escrow status; refresh task/task-list views through events/query invalidation.
- Add beneficiary-readiness check before proposal submission and before hold/release where needed.

## Complexity Tracking

No constitution violations requiring justification.
