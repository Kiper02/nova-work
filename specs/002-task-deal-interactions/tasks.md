---
description: "Task list for Task and Deal Interactions"
---

# Tasks: Task and Deal Interactions

**Input**: Design documents from `/specs/002-task-deal-interactions/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md),
[research.md](./research.md), [data-model.md](./data-model.md),
[contracts/](./contracts/), [quickstart.md](./quickstart.md) and
[constitution](../../.specify/memory/constitution.md).

**Tests**: No test tasks were generated. The feature specification does not
explicitly request test creation and no TDD approach was requested. Validation
uses the scenarios in [quickstart.md](./quickstart.md) plus the repository
quality gates.

**Organization**: Tasks are grouped by user story so each story can be
implemented and validated independently. Every constrained field is cited to its
canonical `data-model.md` definition in at least one implementing task.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: Required in user story phases only (US1-US6)
- Include exact file paths in descriptions

## Path Conventions

- **Backend**: `apps/backend/src/core/`, `apps/backend/src/infrastructure/`,
  `apps/backend/src/presentation/`, `apps/backend/src/modules/`
- **Shared contracts**: `packages/shared/src/`
- **Web**: `apps/web/src/` (FSD: `entities/`, `features/`, `widgets/`, `app/`, `shared/`)
- **Mobile**: `apps/mobile/src/` (FSD: `entities/`, `features/`, `screens/`, `shared/`)
- Keep payment `DealDto`/`DealStatus` and `deals.*` query keys untouched; use
  `AgreementDto`/`AgreementStatus` and `agreements.*` for this feature.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add constants, error codes and shared pagination types before any
feature contract is built.

- [X] T001 Add task/deal constants (`TASK_CATEGORIES`, `TASK_STATUSES`, `TASK_RESPONSE_STATUSES`, `AGREEMENT_STATUSES`, `CONVERSATION_TARGET_TYPES`, message/scope/reason limits and personal page size) to `packages/shared/src/constants/index.ts`
- [X] T002 Add `TASKS.*`, `RESPONSES.*`, `AGREEMENTS.*` and `MESSAGES.*` error codes to `packages/shared/src/errors/error-codes.ts` and mirror the same `ErrorCode` union in `apps/backend/src/core/domain/Shared/error-code.ts`
- [X] T003 [P] Extend shared pagination meta/envelope types in `packages/shared/src/schemas/pagination.ts` and `packages/shared/src/dto/common.ts` so task, response, agreement and conversation collections can reuse `{ data, meta }`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared contracts, backend ports, persistence adapters, migrations,
localization and module skeletons that every user story depends on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 [P] Create shared Task schemas in `packages/shared/src/schemas/task.ts` and DTO types in `packages/shared/src/dto/task.ts` for `data-model.md: Task.id, Task.ownerId, Task.title, Task.description, Task.category, Task.budgetMinor, Task.currency, Task.deadlineAt, Task.status, Task.publishedAt, Task.createdAt, Task.updatedAt` and `Shared Enumerations.TaskCategory/TaskStatus`
- [X] T005 [P] Create shared TaskResponse schemas in `packages/shared/src/schemas/task-response.ts` and DTO types in `packages/shared/src/dto/task-response.ts` for `data-model.md: TaskResponse.id, TaskResponse.taskId, TaskResponse.performerId, TaskResponse.proposedPriceMinor, TaskResponse.proposedCompletionAt, TaskResponse.message, TaskResponse.status, TaskResponse.submittedAt, TaskResponse.updatedAt` and `Shared Enumerations.TaskResponseStatus`
- [X] T006 [P] Create shared Agreement schemas and `StatusEventDto` in `packages/shared/src/schemas/agreement.ts` and DTO types in `packages/shared/src/dto/agreement.ts` for `data-model.md: Agreement.id, Agreement.reference, Agreement.taskId, Agreement.responseId, Agreement.customerId, Agreement.performerId, Agreement.scope, Agreement.responsePriceMinor, Agreement.responseCompletionAt, Agreement.responseMessage, Agreement.amountMinor, Agreement.currency, Agreement.completionTargetAt, Agreement.status, Agreement.customerConfirmedAt, Agreement.performerConfirmedAt, Agreement.completionSubmittedAt, Agreement.completedAt, Agreement.cancelledAt, Agreement.cancellationReason, Agreement.paymentDealId, Agreement.createdAt, Agreement.updatedAt, StatusEvent.fromStatus, StatusEvent.toStatus, StatusEvent.actorId, StatusEvent.reason, StatusEvent.occurredAt`
- [X] T007 [P] Create shared Conversation schemas in `packages/shared/src/schemas/conversation.ts` and DTO types in `packages/shared/src/dto/conversation.ts` for `data-model.md: ConversationMessage.id, ConversationMessage.targetType, ConversationMessage.targetId, ConversationMessage.authorId, ConversationMessage.body, ConversationMessage.createdAt` and `Shared Enumerations.ConversationTargetType`
- [X] T008 Export all new shared schemas, DTOs, constants and error codes from `packages/shared/src/index.ts` so web, mobile and backend consume one contract source
- [X] T009 [P] Add the backend status-event value object, types and helpers in `apps/backend/src/core/domain/Shared/status-event.ts`, `status-event.types.ts` and `status-event.helpers.ts` using `data-model.md: StatusEvent.fromStatus, StatusEvent.toStatus, StatusEvent.actorId, StatusEvent.reason, StatusEvent.occurredAt`
- [X] T010 [P] Add typed backend error classes and sibling type/constant/helper files for each new domain under `apps/backend/src/core/domain/Task/task-domain.error.ts`, `apps/backend/src/core/domain/TaskResponse/task-response-domain.error.ts`, `apps/backend/src/core/domain/Agreement/agreement-domain.error.ts`, `apps/backend/src/core/domain/Conversation/conversation-domain.error.ts` and matching `*.error.types.ts`, `*.error.constants.ts`, `*.error.helpers.ts` files
- [X] T011 [P] Add RU/EN messages for every new error code to `apps/backend/src/presentation/locales/en.ts` and `apps/backend/src/presentation/locales/ru.ts`, and map them to HTTP statuses in `apps/backend/src/presentation/http/filters/all-exceptions.filter.ts`
- [X] T012 [P] Add repository ports in `apps/backend/src/core/ports/task-repository.port.ts`, `task-repository.port.types.ts`, `task-response-repository.port.ts`, `task-response-repository.port.types.ts`, `agreement-repository.port.ts`, `agreement-repository.port.types.ts`, `conversation-message-repository.port.ts` and `conversation-message-repository.port.types.ts`
- [X] T013 Add DI tokens for the four new repositories in `apps/backend/src/modules/tokens.ts` without reusing payment repository tokens
- [X] T014 [P] Add TypeORM persistence entities, schemas, mappers and repositories for tasks and task status events under `apps/backend/src/infrastructure/adapters/database/entities/task.entity.ts`, `task-status-event.entity.ts`, `schemas/task.schema.ts`, `task-status-event.schema.ts`, `mappers/task.mapper.ts`, `task-status-event.mapper.ts`, `repositories/task.repository.ts`, `task-status-event.repository.ts`, citing `data-model.md: Task.id, Task.ownerId, Task.title, Task.description, Task.category, Task.budgetMinor, Task.currency, Task.deadlineAt, Task.status, Task.publishedAt, Task.createdAt, Task.updatedAt, StatusEvent.fromStatus, StatusEvent.toStatus, StatusEvent.actorId, StatusEvent.reason, StatusEvent.occurredAt`
- [X] T015 [P] Add TypeORM persistence entities, schemas, mappers and repositories for task responses under `apps/backend/src/infrastructure/adapters/database/entities/task-response.entity.ts`, `schemas/task-response.schema.ts`, `mappers/task-response.mapper.ts`, `repositories/task-response.repository.ts`, citing `data-model.md: TaskResponse.id, TaskResponse.taskId, TaskResponse.performerId, TaskResponse.proposedPriceMinor, TaskResponse.proposedCompletionAt, TaskResponse.message, TaskResponse.status, TaskResponse.submittedAt, TaskResponse.updatedAt` and the unique `(task_id, performer_id)` constraint
- [X] T016 [P] Add TypeORM persistence entities, schemas, mappers and repositories for agreements and agreement status events under `apps/backend/src/infrastructure/adapters/database/entities/agreement.entity.ts`, `agreement-status-event.entity.ts`, `schemas/agreement.schema.ts`, `agreement-status-event.schema.ts`, `mappers/agreement.mapper.ts`, `agreement-status-event.mapper.ts`, `repositories/agreement.repository.ts`, `agreement-status-event.repository.ts`, citing `data-model.md: Agreement.id, Agreement.reference, Agreement.taskId, Agreement.responseId, Agreement.customerId, Agreement.performerId, Agreement.scope, Agreement.responsePriceMinor, Agreement.responseCompletionAt, Agreement.responseMessage, Agreement.amountMinor, Agreement.currency, Agreement.completionTargetAt, Agreement.status, Agreement.customerConfirmedAt, Agreement.performerConfirmedAt, Agreement.completionSubmittedAt, Agreement.completedAt, Agreement.cancelledAt, Agreement.cancellationReason, Agreement.paymentDealId, Agreement.createdAt, Agreement.updatedAt, StatusEvent.fromStatus, StatusEvent.toStatus, StatusEvent.actorId, StatusEvent.reason, StatusEvent.occurredAt`
- [X] T017 [P] Add TypeORM persistence entity, schema, mapper and repository for conversation messages under `apps/backend/src/infrastructure/adapters/database/entities/conversation-message.entity.ts`, `schemas/conversation-message.schema.ts`, `mappers/conversation-message.mapper.ts`, `repositories/conversation-message.repository.ts`, citing `data-model.md: ConversationMessage.id, ConversationMessage.targetType, ConversationMessage.targetId, ConversationMessage.authorId, ConversationMessage.body, ConversationMessage.createdAt`
- [X] T018 [P] Add migration `apps/backend/src/infrastructure/adapters/database/migrations/20261129120100-create-tasks.ts` creating `tasks` with columns and indexes from `data-model.md: Task.id, Task.ownerId, Task.title, Task.description, Task.category, Task.budgetMinor, Task.currency, Task.deadlineAt, Task.status, Task.publishedAt, Task.createdAt, Task.updatedAt`
- [X] T019 [P] Add migration `apps/backend/src/infrastructure/adapters/database/migrations/20261129120200-create-task-responses.ts` creating `task_responses` with the unique `(task_id, performer_id)` constraint and fields from `data-model.md: TaskResponse.id, TaskResponse.taskId, TaskResponse.performerId, TaskResponse.proposedPriceMinor, TaskResponse.proposedCompletionAt, TaskResponse.message, TaskResponse.status, TaskResponse.submittedAt, TaskResponse.updatedAt`
- [X] T020 [P] Add migration `apps/backend/src/infrastructure/adapters/database/migrations/20261129120300-create-agreements.ts` creating `agreements` with unique `reference`, `task_id`, `response_id`, nullable `payment_deal_id` and fields from `data-model.md: Agreement.id, Agreement.reference, Agreement.taskId, Agreement.responseId, Agreement.customerId, Agreement.performerId, Agreement.scope, Agreement.responsePriceMinor, Agreement.responseCompletionAt, Agreement.responseMessage, Agreement.amountMinor, Agreement.currency, Agreement.completionTargetAt, Agreement.status, Agreement.customerConfirmedAt, Agreement.performerConfirmedAt, Agreement.completionSubmittedAt, Agreement.completedAt, Agreement.cancelledAt, Agreement.cancellationReason, Agreement.paymentDealId, Agreement.createdAt, Agreement.updatedAt`
- [X] T021 [P] Add migration `apps/backend/src/infrastructure/adapters/database/migrations/20261129120400-create-task-status-events.ts` creating `task_status_events` from `data-model.md: StatusEvent.fromStatus, StatusEvent.toStatus, StatusEvent.actorId, StatusEvent.reason, StatusEvent.occurredAt` plus the task id and index
- [X] T022 [P] Add migration `apps/backend/src/infrastructure/adapters/database/migrations/20261129120500-create-agreement-status-events.ts` creating `agreement_status_events` from `data-model.md: StatusEvent.fromStatus, StatusEvent.toStatus, StatusEvent.actorId, StatusEvent.reason, StatusEvent.occurredAt` plus the agreement id and index
- [X] T023 [P] Add migration `apps/backend/src/infrastructure/adapters/database/migrations/20261129120600-create-conversation-messages.ts` creating `conversation_messages` and its `(target_type, target_id, created_at)` index from `data-model.md: ConversationMessage.id, ConversationMessage.targetType, ConversationMessage.targetId, ConversationMessage.authorId, ConversationMessage.body, ConversationMessage.createdAt`
- [X] T024 Register the six new entities and migrations in deployment order in `apps/backend/src/infrastructure/config/typeorm.config.ts`, keeping them after `20261128120700-create-payment-operations.ts`
- [X] T025 Wire the four new repository implementations and DI tokens into `apps/backend/src/infrastructure/infrastructure.module.ts`, reusing `IUnitOfWork` and `EventDispatcherPort` without adding cache ports
- [X] T026 Create empty feature module skeletons in `apps/backend/src/modules/task.module.ts`, `task-response.module.ts`, `agreement.module.ts` and `conversation.module.ts`, then register them in `apps/backend/src/app.module.ts` before `FallbackModule`

**Checkpoint**: Foundation ready; user story work can now begin in parallel.

---

## Phase 3: User Story 1 - Publish a Task (Priority: P1) 🎯 MVP

**Goal**: Let a signed-in customer save, edit, publish, close or cancel a task and
let signed-in users discover published tasks with correct validation and status.

**Independent Test**: As a signed-in customer, create a task, publish it, open
`GET /tasks` and `GET /tasks/:taskId`, and verify all entered fields, owner,
status and response count where authorized.

### Implementation for User Story 1

- [X] T027 [P] [US1] Implement the Task domain entity, types and helpers in `apps/backend/src/core/domain/Task/task.entity.ts`, `task.entity.types.ts` and `task.entity.helpers.ts` using `data-model.md: Task.id, Task.ownerId, Task.title, Task.description, Task.category, Task.budgetMinor, Task.currency, Task.deadlineAt, Task.status, Task.publishedAt, Task.createdAt, Task.updatedAt`
- [X] T028 [P] [US1] Add Task status constants, domain errors, typed error constants and event factories in `apps/backend/src/core/domain/Task/task-status.constants.ts`, `task-domain.error.ts`, `task-domain.error.constants.ts` and `task-events.ts`
- [X] T029 [P] [US1] Implement `CreateTaskUseCase` in `apps/backend/src/core/use-cases/task/create-task.use-case.ts` so a signed-in owner creates a private `DRAFT` with validated `data-model.md: Task.title, Task.description, Task.category, Task.budgetMinor, Task.deadlineAt` and immutable `Task.ownerId, Task.createdAt`
- [X] T030 [P] [US1] Implement `PublishTaskUseCase` in `apps/backend/src/core/use-cases/task/publish-task.use-case.ts` so only the owner can move `DRAFT` to `OPEN`, set `Task.publishedAt` and append a task status event inside `IUnitOfWork`
- [X] T031 [P] [US1] Implement `UpdateTaskUseCase` in `apps/backend/src/core/use-cases/task/update-task.use-case.ts` so the owner can edit only `DRAFT` or `OPEN` tasks and `Task.updatedAt` changes with every mutation
- [X] T032 [P] [US1] Implement `CloseTaskUseCase` in `apps/backend/src/core/use-cases/task/close-task.use-case.ts` so an owner closes an `OPEN` task with no agreement and terminal `Task.status` is enforced
- [X] T033 [P] [US1] Implement `CancelTaskUseCase` in `apps/backend/src/core/use-cases/task/cancel-task.use-case.ts` so an owner cancels a `DRAFT` or `OPEN` task with no agreement and appends a status event atomically
- [X] T034 [P] [US1] Implement `ListOpenTasksUseCase` in `apps/backend/src/core/use-cases/task/list-open-tasks.use-case.ts` with keyword, category, budget-range and deadline filters and exclusion of expired tasks per `contracts/tasks-api.md`
- [X] T035 [P] [US1] Implement `GetTaskDetailUseCase` in `apps/backend/src/core/use-cases/task/get-task-detail.use-case.ts` so drafts are owner-only and `responseCount` is returned only to the owner
- [X] T036 [P] [US1] Add Task HTTP DTOs in `apps/backend/src/presentation/http/dto/task/create-task.dto.ts`, `update-task.dto.ts`, `list-tasks-query.dto.ts`, `task-response.dto.ts` and `task-detail-response.dto.ts`
- [X] T037 [US1] Add class-based `TaskMapper` with `toInput`/`toResponse` methods in `apps/backend/src/presentation/mappers/task.mapper.ts`
- [X] T038 [US1] Add `TaskController` in `apps/backend/src/presentation/http/controllers/task.controller.ts` with `POST /tasks`, `POST /tasks/:taskId/publish`, `PATCH /tasks/:taskId`, `POST /tasks/:taskId/close`, `POST /tasks/:taskId/cancel`, `GET /tasks`, `GET /tasks/mine` and `GET /tasks/:taskId`, using `requireSession` from `apps/backend/src/presentation/http/session.helper.ts`
- [X] T039 [US1] Wire Task use cases and repository into `apps/backend/src/modules/task.module.ts`
- [X] T040 [P] [US1] Add `tasks`, `task`, `taskStatus` and `taskList` query keys plus invalidation kinds in `apps/web/src/shared/query/query-key.factory.ts` and `apps/web/src/shared/query/invalidation.ts`
- [X] T041 [P] [US1] Add web `TaskApi` and DTO-to-domain mapper in `apps/web/src/entities/task/api/task-api.ts` and `apps/web/src/entities/task/api/task.mapper.ts`
- [X] T042 [P] [US1] Add web task hooks using shared Zod schemas and TanStack Query in `apps/web/src/features/tasks/api/use-tasks.ts`
- [X] T043 [P] [US1] Add web task form/list/widgets and routes in `apps/web/src/widgets/tasks/ui/task-form.tsx`, `apps/web/src/widgets/tasks/ui/task-list.tsx`, `apps/web/src/app/tasks/page.tsx` and `apps/web/src/app/tasks/new/page.tsx`, displaying server errors through `apps/web/src/shared/api/use-api-error-toast.ts`
- [X] T044 [P] [US1] Add `tasks`, `task`, `taskStatus` and `taskList` query keys plus invalidation kinds in `apps/mobile/src/shared/query/query-key.factory.ts` and `apps/mobile/src/shared/query/invalidation.ts`
- [X] T045 [P] [US1] Add mobile `TaskApi` and DTO-to-domain mapper in `apps/mobile/src/entities/task/api/task-api.ts` and `apps/mobile/src/entities/task/api/task.mapper.ts`
- [X] T046 [P] [US1] Add mobile task hooks in `apps/mobile/src/features/tasks/api/use-tasks.ts` using shared Zod schemas and `zodFormOptions`
- [X] T047 [US1] Add mobile task screens in `apps/mobile/src/screens/tasks/tasks-screen.tsx` and `apps/mobile/src/screens/tasks/task-form-screen.tsx`, register routes in `apps/mobile/src/shared/navigation/routes.ts` and `apps/mobile/src/app.tsx`, and display errors through `apps/mobile/src/shared/api/show-api-error.ts`

**Checkpoint**: US1 is independently usable on web and mobile; no deal or response behavior is required.

---

## Phase 4: User Story 2 - Find Tasks and Submit a Response (Priority: P1)

**Goal**: Let a signed-in performer find open tasks, submit one active response
with proposed terms, update or withdraw it while the task is open, and let the
task owner review or reject responses.

**Independent Test**: As a performer, find a published task from another user,
submit a complete response, then verify from the customer's view that the
response appears with proposed terms and submission time.

### Implementation for User Story 2

- [X] T048 [P] [US2] Implement the TaskResponse domain entity, types and helpers in `apps/backend/src/core/domain/TaskResponse/task-response.entity.ts`, `task-response.entity.types.ts` and `task-response.entity.helpers.ts` using `data-model.md: TaskResponse.id, TaskResponse.taskId, TaskResponse.performerId, TaskResponse.proposedPriceMinor, TaskResponse.proposedCompletionAt, TaskResponse.message, TaskResponse.status, TaskResponse.submittedAt, TaskResponse.updatedAt`
- [X] T049 [P] [US2] Add TaskResponse status constants, domain errors and event factories in `apps/backend/src/core/domain/TaskResponse/task-response-status.constants.ts`, `task-response-domain.error.ts` and `task-response-events.ts`
- [X] T050 [P] [US2] Implement `SubmitTaskResponseUseCase` in `apps/backend/src/core/use-cases/task-response/submit-task-response.use-case.ts` enforcing non-owner, `OPEN`, unexpired and one-active-row rules for `TaskResponse.taskId, TaskResponse.performerId, TaskResponse.proposedPriceMinor, TaskResponse.proposedCompletionAt, TaskResponse.message`
- [X] T051 [P] [US2] Implement `UpdateTaskResponseUseCase` in `apps/backend/src/core/use-cases/task-response/update-task-response.use-case.ts` so the performer mutates the existing row and sets `TaskResponse.status` to `UPDATED` while the task is open
- [X] T052 [P] [US2] Implement `WithdrawTaskResponseUseCase` in `apps/backend/src/core/use-cases/task-response/withdraw-task-response.use-case.ts` so only an active response can reach `WITHDRAWN` and `TaskResponse.updatedAt` is recorded
- [X] T053 [P] [US2] Implement `ListTaskResponsesUseCase` in `apps/backend/src/core/use-cases/task-response/list-task-responses.use-case.ts` so only the task owner can page and filter responses
- [X] T054 [P] [US2] Implement `RejectTaskResponseUseCase` in `apps/backend/src/core/use-cases/task-response/reject-task-response.use-case.ts` so only the task owner can reject `SUBMITTED` or `UPDATED` responses
- [X] T055 [P] [US2] Add TaskResponse HTTP DTOs and class-based mapper in `apps/backend/src/presentation/http/dto/task-response/submit-task-response.dto.ts`, `update-task-response.dto.ts`, `list-task-responses-query.dto.ts`, `task-response-response.dto.ts` and `apps/backend/src/presentation/mappers/task-response.mapper.ts`
- [X] T056 [US2] Add `TaskResponseController` in `apps/backend/src/presentation/http/controllers/task-response.controller.ts` with `POST /tasks/:taskId/responses`, `GET /tasks/:taskId/responses`, `PATCH /responses/:responseId`, `POST /responses/:responseId/withdraw` and `POST /responses/:responseId/reject`; leave the accept route for US3
- [X] T057 [US2] Wire TaskResponse use cases and repository into `apps/backend/src/modules/task-response.module.ts`
- [X] T058 [P] [US2] Add `responses`, `response` and `responseList` query keys plus invalidation kinds in `apps/web/src/shared/query/query-key.factory.ts` and `apps/web/src/shared/query/invalidation.ts`
- [X] T059 [P] [US2] Add web response API, hooks, search filters, response form and owner review widgets in `apps/web/src/entities/task-response/api/task-response-api.ts`, `apps/web/src/features/task-responses/api/use-task-responses.ts`, `apps/web/src/widgets/tasks/ui/task-search.tsx` and `apps/web/src/widgets/task-responses/ui/response-form.tsx`
- [X] T060 [P] [US2] Add `responses`, `response` and `responseList` query keys plus invalidation kinds in `apps/mobile/src/shared/query/query-key.factory.ts` and `apps/mobile/src/shared/query/invalidation.ts`
- [X] T061 [P] [US2] Add mobile response API and hooks in `apps/mobile/src/entities/task-response/api/task-response-api.ts` and `apps/mobile/src/features/task-responses/api/use-task-responses.ts`
- [X] T062 [US2] Add mobile task search and response screens in `apps/mobile/src/screens/tasks/task-search-screen.tsx`, `apps/mobile/src/screens/task-responses/response-form-screen.tsx` and `apps/mobile/src/screens/task-responses/owner-responses-screen.tsx`, and register their routes in `apps/mobile/src/shared/navigation/routes.ts` and `apps/mobile/src/app.tsx`

**Checkpoint**: US1 and US2 work together; performers can respond and owners can review without deals.

---

## Phase 5: User Story 3 - Select a Response and Create a Deal (Priority: P1)

**Goal**: Let the task owner accept one response and create an Agreement with
the correct parties, lineage, original terms and editable final terms.

**Independent Test**: Create a task with two responses, accept one, and verify a
single `PENDING_CONFIRMATION` agreement with the correct parties, linked task and
response, original response terms and final terms.

### Implementation for User Story 3

- [X] T063 [P] [US3] Implement the Agreement domain entity, types and helpers in `apps/backend/src/core/domain/Agreement/agreement.entity.ts`, `agreement.entity.types.ts` and `agreement.entity.helpers.ts` using `data-model.md: Agreement.id, Agreement.reference, Agreement.taskId, Agreement.responseId, Agreement.customerId, Agreement.performerId, Agreement.scope, Agreement.responsePriceMinor, Agreement.responseCompletionAt, Agreement.responseMessage, Agreement.amountMinor, Agreement.currency, Agreement.completionTargetAt, Agreement.status, Agreement.paymentDealId, Agreement.createdAt, Agreement.updatedAt`
- [X] T064 [P] [US3] Add Agreement status constants, domain errors and event factories in `apps/backend/src/core/domain/Agreement/agreement-status.constants.ts`, `agreement-domain.error.ts` and `agreement-events.ts`
- [X] T065 [P] [US3] Implement `CreateAgreementFromResponseUseCase` in `apps/backend/src/core/use-cases/agreement/create-agreement-from-response.use-case.ts` so acceptance, task `IN_DEAL` and agreement creation commit atomically, with `reference`, original terms snapshot and final terms from `data-model.md: Agreement.reference, Agreement.responsePriceMinor, Agreement.responseCompletionAt, Agreement.responseMessage, Agreement.scope, Agreement.amountMinor, Agreement.completionTargetAt`
- [X] T066 [US3] Add the accept handler to `apps/backend/src/presentation/http/controllers/task-response.controller.ts` so `POST /responses/:responseId/accept` calls the agreement use case and returns `AgreementDto` with `201`
- [X] T067 [P] [US3] Add Agreement HTTP DTOs and class-based mapper in `apps/backend/src/presentation/http/dto/agreement/reject-agreement.dto.ts`, `cancel-agreement.dto.ts`, `agreement-response.dto.ts`, `status-event-response.dto.ts` and `apps/backend/src/presentation/mappers/agreement.mapper.ts` so both parties can compare original and final terms
- [X] T068 [US3] Add `GET /agreements/:agreementId` to `apps/backend/src/presentation/http/controllers/agreement.controller.ts` with party-only access
- [X] T069 [US3] Wire Agreement use cases and repository into `apps/backend/src/modules/agreement.module.ts`
- [X] T070 [P] [US3] Add `agreements`, `agreement` and `agreementList` query keys plus invalidation kinds in `apps/web/src/shared/query/query-key.factory.ts` and `apps/web/src/shared/query/invalidation.ts`
- [X] T071 [P] [US3] Add web agreement API, hooks, response review and agreement review widgets in `apps/web/src/entities/agreement/api/agreement-api.ts`, `apps/web/src/features/agreements/api/use-agreements.ts`, `apps/web/src/widgets/task-responses/ui/response-review.tsx` and `apps/web/src/widgets/agreements/ui/agreement-review.tsx`
- [X] T072 [P] [US3] Add web agreement routes in `apps/web/src/app/agreements/[agreementId]/page.tsx` and `apps/web/src/app/tasks/[taskId]/responses/page.tsx`
- [X] T073 [P] [US3] Add `agreements`, `agreement` and `agreementList` query keys plus invalidation kinds in `apps/mobile/src/shared/query/query-key.factory.ts` and `apps/mobile/src/shared/query/invalidation.ts`
- [X] T074 [US3] Add mobile agreement API, hooks and review screens in `apps/mobile/src/entities/agreement/api/agreement-api.ts`, `apps/mobile/src/features/agreements/api/use-agreements.ts`, `apps/mobile/src/screens/agreements/agreement-review-screen.tsx` and `apps/mobile/src/screens/task-responses/owner-responses-screen.tsx`, and register routes in `apps/mobile/src/shared/navigation/routes.ts` and `apps/mobile/src/app.tsx`

**Checkpoint**: A complete task → response → agreement creation path works on both clients.

---

## Phase 6: User Story 4 - Confirm and Track Deal Progress (Priority: P2)

**Goal**: Let both parties confirm final terms, record two-stage completion,
cancel with a reason, and read an immutable status history.

**Independent Test**: Create an agreement, confirm from both accounts, submit
and accept completion, and verify final status plus chronological status events
from both accounts.

### Implementation for User Story 4

- [X] T075 [P] [US4] Extend `apps/backend/src/core/domain/Agreement/agreement.entity.helpers.ts` with transition helpers for `data-model.md: Agreement.status, Agreement.customerConfirmedAt, Agreement.performerConfirmedAt, Agreement.completionSubmittedAt, Agreement.completedAt, Agreement.cancelledAt, Agreement.cancellationReason`
- [X] T076 [P] [US4] Implement `ConfirmAgreementUseCase` in `apps/backend/src/core/use-cases/agreement/confirm-agreement.use-case.ts` so the session role sets only the caller's confirmation timestamp and activates the agreement after both confirmations
- [X] T077 [P] [US4] Implement `RejectAgreementUseCase` in `apps/backend/src/core/use-cases/agreement/reject-agreement.use-case.ts` so a party can reject pending terms with a reason and reach `CANCELLED` atomically
- [X] T078 [P] [US4] Implement `CancelAgreementUseCase` in `apps/backend/src/core/use-cases/agreement/cancel-agreement.use-case.ts` so a party can cancel `PENDING_CONFIRMATION` or `ACTIVE` with a reason and terminal states are immutable
- [X] T079 [P] [US4] Implement `SubmitCompletionUseCase` in `apps/backend/src/core/use-cases/agreement/submit-completion.use-case.ts` so only the performer sets `Agreement.completionSubmittedAt` while `ACTIVE`
- [X] T080 [P] [US4] Implement `AcceptCompletionUseCase` in `apps/backend/src/core/use-cases/agreement/accept-completion.use-case.ts` so only the customer sets `Agreement.completedAt` after performer submission
- [X] T081 [US4] Extend `apps/backend/src/core/use-cases/agreement/get-agreement-detail.use-case.ts`, `apps/backend/src/presentation/mappers/agreement.mapper.ts` and `apps/backend/src/presentation/http/dto/agreement/status-event-response.dto.ts` to expose chronological status events for both parties
- [X] T082 [US4] Extend `apps/backend/src/presentation/http/controllers/agreement.controller.ts` with `POST /agreements/:agreementId/confirm`, `reject`, `cancel`, `completion` and `completion/accept` using `requireSession`
- [X] T083 [P] [US4] Add web agreement progress hooks and UI in `apps/web/src/features/agreements/api/use-agreements.ts` and `apps/web/src/widgets/agreements/ui/agreement-progress.tsx`, including status history and reason display
- [X] T084 [US4] Add mobile agreement progress screens in `apps/mobile/src/screens/agreements/agreement-progress-screen.tsx`, update `apps/mobile/src/screens/agreements/agreement-review-screen.tsx`, and register routes in `apps/mobile/src/shared/navigation/routes.ts` and `apps/mobile/src/app.tsx`

**Checkpoint**: Agreements progress through confirm, completion and cancellation with readable history.

---

## Phase 7: User Story 5 - Communicate About a Task or Deal (Priority: P2)

**Goal**: Let authorized participants post and read immutable messages in task
or agreement conversations with correct visibility and terminal read-only rules.

**Independent Test**: Post a task message as performer and customer, create an
agreement, post a deal-level message, and verify no other user can read either
conversation.

### Implementation for User Story 5

- [X] T085 [P] [US5] Implement the ConversationMessage domain entity, types and helpers in `apps/backend/src/core/domain/Conversation/conversation-message.entity.ts`, `conversation-message.entity.types.ts` and `conversation-message.entity.helpers.ts` using `data-model.md: ConversationMessage.id, ConversationMessage.targetType, ConversationMessage.targetId, ConversationMessage.authorId, ConversationMessage.body, ConversationMessage.createdAt`
- [X] T086 [P] [US5] Add conversation target constants and domain errors in `apps/backend/src/core/domain/Conversation/conversation-target.constants.ts` and `apps/backend/src/core/domain/Conversation/conversation-domain.error.ts`
- [X] T087 [P] [US5] Implement `SendTaskMessageUseCase` and `ListTaskMessagesUseCase` in `apps/backend/src/core/use-cases/conversation/send-task-message.use-case.ts` and `list-task-messages.use-case.ts` so only the owner and responders can read or post
- [X] T088 [P] [US5] Implement `SendAgreementMessageUseCase` and `ListAgreementMessagesUseCase` in `apps/backend/src/core/use-cases/conversation/send-agreement-message.use-case.ts` and `list-agreement-messages.use-case.ts` so only parties can read and terminal agreements are read-only
- [X] T089 [P] [US5] Add Conversation HTTP DTOs and class-based mapper in `apps/backend/src/presentation/http/dto/conversation/post-message.dto.ts`, `list-messages-query.dto.ts`, `conversation-message-response.dto.ts` and `apps/backend/src/presentation/mappers/conversation.mapper.ts`
- [X] T090 [US5] Add `ConversationController` in `apps/backend/src/presentation/http/controllers/conversation.controller.ts` with the four task/agreement message routes from `contracts/conversations-api.md`
- [X] T091 [US5] Wire Conversation use cases and repository into `apps/backend/src/modules/conversation.module.ts`
- [X] T092 [P] [US5] Add web conversation query keys, invalidation kinds, API, hooks and UI in `apps/web/src/shared/query/query-key.factory.ts`, `apps/web/src/shared/query/invalidation.ts`, `apps/web/src/entities/conversation/api/conversation-api.ts`, `apps/web/src/features/conversations/api/use-conversations.ts` and `apps/web/src/widgets/conversations/ui/conversation-thread.tsx`
- [X] T093 [US5] Add mobile conversation query keys, invalidation kinds, API, hooks and screens in `apps/mobile/src/shared/query/query-key.factory.ts`, `apps/mobile/src/shared/query/invalidation.ts`, `apps/mobile/src/entities/conversation/api/conversation-api.ts`, `apps/mobile/src/features/conversations/api/use-conversations.ts` and `apps/mobile/src/screens/conversations/conversation-screen.tsx`, and register the route in `apps/mobile/src/shared/navigation/routes.ts` and `apps/mobile/src/app.tsx`

**Checkpoint**: Task and agreement conversations work with isolated, immutable history.

---

## Phase 8: User Story 6 - Manage Personal Tasks, Responses and Deals (Priority: P2)

**Goal**: Give each user paged personal views of their own tasks, responses and
agreements with status filters, next actions and detail navigation.

**Independent Test**: Create items for two users, then verify each user sees
only their own items with correct totals, page boundaries, filters and detail
access.

### Implementation for User Story 6

- [X] T094 [P] [US6] Implement `ListMyTasksUseCase` in `apps/backend/src/core/use-cases/task/list-my-tasks.use-case.ts` with owner scoping, status filters and `responseCount`
- [X] T095 [P] [US6] Implement `ListMyResponsesUseCase` in `apps/backend/src/core/use-cases/task-response/list-my-responses.use-case.ts` with performer scoping, status filters, task title and proposed price
- [X] T096 [P] [US6] Implement `ListMyAgreementsUseCase` in `apps/backend/src/core/use-cases/agreement/list-my-agreements.use-case.ts` with party scoping, status filters, counterparty, amount, completion target and next action
- [X] T097 [P] [US6] Add personal-list query DTOs in `apps/backend/src/presentation/http/dto/task/list-my-tasks-query.dto.ts`, `apps/backend/src/presentation/http/dto/task-response/list-my-responses-query.dto.ts` and `apps/backend/src/presentation/http/dto/agreement/list-my-agreements-query.dto.ts`, reusing shared pagination bounds
- [X] T098 [US6] Register personal collection routes before parameterized routes in `apps/backend/src/presentation/http/controllers/task.controller.ts`, `task-response.controller.ts` and `agreement.controller.ts`, verifying the literal routes win
- [X] T099 [P] [US6] Add web personal list pages and 20-item pagination controls in `apps/web/src/app/tasks/mine/page.tsx`, `apps/web/src/app/responses/mine/page.tsx`, `apps/web/src/app/agreements/mine/page.tsx` and `apps/web/src/widgets/agreements/ui/agreement-list.tsx`
- [X] T100 [P] [US6] Add mobile personal list screens and pagination controls in `apps/mobile/src/screens/tasks/my-tasks-screen.tsx`, `apps/mobile/src/screens/task-responses/my-responses-screen.tsx`, `apps/mobile/src/screens/agreements/my-agreements-screen.tsx`, and register routes in `apps/mobile/src/shared/navigation/routes.ts` and `apps/mobile/src/app.tsx`
- [X] T101 [US6] Add detail navigation and not-found/denied handling to the personal lists in `apps/web/src/widgets/tasks/ui/task-list.tsx`, `apps/web/src/widgets/task-responses/ui/response-list.tsx`, `apps/web/src/widgets/agreements/ui/agreement-list.tsx` and the three mobile personal screens

**Checkpoint**: All six stories are independently functional and searchable through personal views.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Enforce architecture, isolation, localization, documentation and
verification before handoff.

- [X] T102 [P] Verify no file under `apps/backend/src/core/` imports `infrastructure/`, `presentation/`, `@nestjs/*` or `typeorm`, and verify one exported class per file plus sibling type/constant/helper files under `apps/backend/src/core/`, `apps/backend/src/infrastructure/` and `apps/backend/src/presentation/`
- [ ] T103 Verify payment isolation by confirming no changes to `apps/backend/src/core/domain/PaymentDeal/`, `apps/backend/src/presentation/http/controllers/payment.controller.ts`, `packages/shared/src/dto/payments.ts`, `packages/shared/src/schemas/payments.ts`, `apps/web/src/entities/deal/api/deal-api.ts` and `apps/mobile/src/entities/deal/api/deal-api.ts`
- [X] T104 [P] Run the repository quality gates defined in `package.json` and `turbo.json`: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm build` and `pnpm test`, fixing any issue introduced by this feature
- [ ] T105 Apply migrations with `pnpm --filter backend migration:run` on a fresh database and complete every scenario in `specs/002-task-deal-interactions/quickstart.md`
- [X] T106 [P] Verify Swagger coverage by checking controller DTO decorators in `apps/backend/src/presentation/http/dto/task/`, `task-response/`, `agreement/` and `conversation/` against the four files in `specs/002-task-deal-interactions/contracts/`
- [X] T107 Verify localized error coverage end to end across `packages/shared/src/errors/error-codes.ts`, `apps/backend/src/core/domain/Shared/error-code.ts`, `apps/backend/src/presentation/locales/en.ts`, `apps/backend/src/presentation/locales/ru.ts` and `apps/backend/src/presentation/http/filters/all-exceptions.filter.ts`, including no client-side error dictionaries
- [X] T108 Verify no new backend cache keys and no stale client state by checking `apps/backend/src/infrastructure/adapters/cache/cache-key.registry.ts`, `apps/web/src/shared/query/invalidation.ts` and `apps/mobile/src/shared/query/invalidation.ts`; agreement mutations must invalidate only task/response/agreement/conversation families

**Checkpoint**: Feature is ready for review and handoff.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; start immediately.
- **Foundational (Phase 2)**: Depends on Setup; blocks every user story.
- **User Stories (Phases 3-8)**: Depend on Foundational completion.
  - US1, US2 and US3 can proceed in parallel after Foundational.
  - US4 depends on US3 for agreements, but can be seeded independently in tests.
  - US5 depends on US1/US2 for task conversations and US3 for agreement conversations.
  - US6 depends on US1-US5 for realistic personal data, but each list can be tested with seeded rows.
- **Polish (Phase 9)**: Depends on all desired user stories being complete.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories; foundational repositories and ports are enough.
- **US2 (P1)**: Uses US1 task status rules and open-task listing; response logic is independently testable with seeded tasks.
- **US3 (P1)**: Uses US2 responses; acceptance is independently testable with seeded active responses.
- **US4 (P2)**: Uses US3 agreements; status actions are independently testable with seeded agreements.
- **US5 (P2)**: Uses US1/US2 task access and US3 agreement access; message rules are independently testable with seeded targets.
- **US6 (P2)**: Uses data from all earlier stories; pagination and ownership can be tested with seeded rows.

### Within Each User Story

- Domain entity/types/helpers before use cases.
- Use cases before DTOs/mappers/controllers.
- Controller wiring before client APIs.
- Client query keys/invalidation before hooks and UI.
- Story checkpoint before moving to the next priority.

### Parallel Opportunities

- All `[P]` tasks touch different files or independent layers.
- Setup T003 and all `[P]` Foundational tasks can run in parallel within their phase.
- US1, US2 and US3 can be assigned to different developers after Foundational.
- Client query-key tasks, entity APIs, hooks and screens can run in parallel after the relevant controller contract exists.
- Web/mobile work can run in parallel by separate developers.
- Polish architecture, Swagger and cache checks can run in parallel.

---

## Parallel Execution Examples: User Story 1

```text
Batch A (domain, different files):
  T027 Task entity/helpers
  T028 Task constants/errors/events

Batch B (use cases, different files after T027-T028):
  T029 CreateTaskUseCase
  T030 PublishTaskUseCase
  T031 UpdateTaskUseCase
  T032 CloseTaskUseCase
  T033 CancelTaskUseCase
  T034 ListOpenTasksUseCase
  T035 GetTaskDetailUseCase

Batch C (clients, different files after controller contract):
  T040 web query keys/invalidation
  T044 mobile query keys/invalidation
  T041 web TaskApi
  T045 mobile TaskApi
```

## Parallel Execution Examples: User Story 2

```text
Batch A (domain and use cases, different files):
  T048 TaskResponse entity/helpers
  T049 TaskResponse constants/errors/events
  T050-T054 response use cases

Batch B (clients after controller contract):
  T058 web response keys
  T060 mobile response keys
  T059 web response API/hooks/UI
  T061 mobile response API/hooks
```

## Parallel Execution Examples: User Story 3

```text
Batch A:
  T063 Agreement entity/helpers
  T064 Agreement constants/errors/events
  T065 CreateAgreementFromResponseUseCase

Batch B after controller contract:
  T070 web agreement keys
  T073 mobile agreement keys
  T071 web agreement API/hooks/UI
  T074 mobile agreement API/hooks/screens
```

## Parallel Execution Examples: User Story 4

```text
Batch A (status use cases, different files):
  T076 ConfirmAgreementUseCase
  T077 RejectAgreementUseCase
  T078 CancelAgreementUseCase
  T079 SubmitCompletionUseCase
  T080 AcceptCompletionUseCase

Batch B after controller routes:
  T083 web progress UI
  T084 mobile progress screens
```

## Parallel Execution Examples: User Story 5

```text
Batch A:
  T085 ConversationMessage entity/helpers
  T086 Conversation constants/errors
  T087 task conversation use cases
  T088 agreement conversation use cases

Batch B after controller routes:
  T092 web conversation slice
  T093 mobile conversation slice
```

## Parallel Execution Examples: User Story 6

```text
Batch A (use cases and DTOs, different files):
  T094 ListMyTasksUseCase
  T095 ListMyResponsesUseCase
  T096 ListMyAgreementsUseCase
  T097 personal-list DTOs

Batch B after controller routes:
  T099 web personal pages
  T100 mobile personal screens
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (**critical blocker**).
3. Complete Phase 3: US1.
4. **STOP and VALIDATE** US1 independently on web and mobile.
5. Deploy/demo the private-draft → publish → discover path if ready.

**Suggested MVP scope**: US1 only. The first end-to-end deal demo requires US1+US2+US3.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. Add US1 → validate draft/publish/discovery.
3. Add US2 → validate responses and owner review.
4. Add US3 → validate agreement creation and first full deal demo.
5. Add US4 → validate confirm/complete/cancel and history.
6. Add US5 → validate conversations.
7. Add US6 → validate personal management.
8. Polish → validate architecture, payments isolation, localization, cache and full quickstart.

### Parallel Team Strategy

With multiple developers after Foundational:

- Developer A: US1 → US2 → US6 web.
- Developer B: US3 → US4 → US6 backend.
- Developer C: US5 → mobile parity.
- All developers run the story checkpoint before merging their next task group.

---

## Notes

- `[P]` tasks use different files and have no dependency on incomplete tasks.
- `[Story]` labels map tasks to spec.md user stories (US1-US6).
- No test tasks are included; validation is defined in `quickstart.md`.
- Commit after each task or logical group.
- Stop at every checkpoint to validate the story independently.
- Avoid same-file conflicts, vague descriptions and cross-story dependencies that break independence.
