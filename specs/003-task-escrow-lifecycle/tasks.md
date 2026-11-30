# Tasks: Task Escrow Lifecycle

**Input**: Design documents from `/specs/003-task-escrow-lifecycle/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in the specification. Validation is covered by the Polish phase and `quickstart.md`; do not add TDD-only test tasks unless scope changes.

**Organization**: Tasks are grouped by user story so each story can be implemented and validated independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete work)
- **[Story]**: User story label (`[US1]`..`[US5]`) for story-phase tasks only
- Every task includes an exact file path
- Constrained-field tasks cite `data-model.md` with the exact `Entity.field`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare shared contracts and workspace scaffolding used by all stories.

- [X] T001 Add escrow lifecycle status/error constants in `packages/shared/src/constants/index.ts` and `packages/shared/src/errors/error-codes.ts`
- [X] T002 [P] Create shared task escrow Zod schemas in `packages/shared/src/schemas/task.ts` and export them from `packages/shared/src/schemas/index.ts`
- [X] T003 [P] Create shared proposal Zod schemas in `packages/shared/src/schemas/task-response.ts` and export them from `packages/shared/src/schemas/index.ts`
- [X] T004 [P] Create shared escrow/payment Zod schemas in `packages/shared/src/schemas/payments.ts` and export them from `packages/shared/src/schemas/index.ts`
- [X] T005 [P] Create shared task DTO types in `packages/shared/src/dto/task.ts` and export them from `packages/shared/src/dto/index.ts`
- [X] T006 [P] Create shared proposal DTO types in `packages/shared/src/dto/task-response.ts` and export them from `packages/shared/src/dto/index.ts`
- [X] T007 [P] Create shared escrow/payment DTO types in `packages/shared/src/dto/payments.ts` and export them from `packages/shared/src/dto/index.ts`
- [X] T008 Wire new shared exports in `packages/shared/src/index.ts` and update contract barrel files in `packages/shared/src/contracts/index.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core schema/domain/infrastructure work that MUST be complete before user story implementation.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T009 Create task lifecycle/status event migration in `apps/backend/src/infrastructure/adapters/database/migrations/20261130120000-extend-tasks-for-escrow-lifecycle.ts` covering `data-model.md` fields `Task.status`, `Task.publishedAt`, `Task.reviewSubmittedAt`, `Task.completedAt`, `Task.cancelledAt`, `Task.selectedProposalId`, `Task.selectedPerformerId`, `Task.escrowDealId`
- [X] T010 [P] Create proposal status-event migration in `apps/backend/src/infrastructure/adapters/database/migrations/20261130120100-create-task-response-status-events.ts` covering `data-model.md` fields `ProposalStatusEvent.id`, `ProposalStatusEvent.proposalId`, `ProposalStatusEvent.actorId`, `ProposalStatusEvent.fromStatus`, `ProposalStatusEvent.toStatus`, `ProposalStatusEvent.reason`, `ProposalStatusEvent.occurredAt`
- [X] T011 [P] Create escrow deal extension/audit migration in `apps/backend/src/infrastructure/adapters/database/migrations/20261130120200-extend-payment-deals-for-escrow.ts` covering `data-model.md` fields `EscrowDeal.taskId`, `EscrowDeal.proposalId`, `EscrowDeal.customerId`, `EscrowDeal.performerId`, `EscrowDeal.beneficiaryId`, `EscrowDeal.platformFeeMinor`, `EscrowDeal.netPayoutMinor`, `EscrowDeal.heldAt`, `EscrowDeal.releasedAt`, `EscrowDeal.failureReason`
- [X] T012 [P] Add Task domain status/constants/helpers for the new lifecycle in `apps/backend/src/core/domain/Task/task-status.constants.ts` and `apps/backend/src/core/domain/Task/task-status.helpers.ts` covering `data-model.md` field `Task.status`
- [X] T013 [P] Extend Task entity/types/helpers for escrow lifecycle fields in `apps/backend/src/core/domain/Task/task.entity.ts`, `apps/backend/src/core/domain/Task/task.entity.types.ts`, and `apps/backend/src/core/domain/Task/task.entity.helpers.ts` covering `data-model.md` fields `Task.id`, `Task.ownerId`, `Task.title`, `Task.description`, `Task.category`, `Task.budgetMinor`, `Task.currency`, `Task.deadlineAt`, `Task.status`, `Task.publishedAt`, `Task.reviewSubmittedAt`, `Task.completedAt`, `Task.cancelledAt`, `Task.selectedProposalId`, `Task.selectedPerformerId`, `Task.escrowDealId`, `Task.createdAt`, `Task.updatedAt`
- [X] T014 [P] Extend TaskResponse/Proposal entity/types/helpers for decision timestamps in `apps/backend/src/core/domain/TaskResponse/task-response.entity.ts`, `apps/backend/src/core/domain/TaskResponse/task-response.entity.types.ts`, and `apps/backend/src/core/domain/TaskResponse/task-response.entity.helpers.ts` covering `data-model.md` fields `Proposal.id`, `Proposal.taskId`, `Proposal.performerId`, `Proposal.message`, `Proposal.proposedPriceMinor`, `Proposal.proposedCompletionAt`, `Proposal.status`, `Proposal.submittedAt`, `Proposal.updatedAt`, `Proposal.decidedAt`
- [X] T015 [P] Add ProposalStatusEvent domain model in `apps/backend/src/core/domain/TaskResponse/task-response-status-event.entity.ts` and `apps/backend/src/core/domain/TaskResponse/task-response-status-event.entity.types.ts` covering `data-model.md` fields `ProposalStatusEvent.id`, `ProposalStatusEvent.proposalId`, `ProposalStatusEvent.actorId`, `ProposalStatusEvent.fromStatus`, `ProposalStatusEvent.toStatus`, `ProposalStatusEvent.reason`, `ProposalStatusEvent.occurredAt`
- [X] T016 [P] Extend PaymentDeal escrow entity/types/helpers in `apps/backend/src/core/domain/Payment/payment-deal.entity.ts`, `apps/backend/src/core/domain/Payment/payment-deal.entity.types.ts`, and `apps/backend/src/core/domain/Payment/payment-deal.entity.helpers.ts` covering `data-model.md` fields `EscrowDeal.id`, `EscrowDeal.taskId`, `EscrowDeal.proposalId`, `EscrowDeal.customerId`, `EscrowDeal.performerId`, `EscrowDeal.beneficiaryId`, `EscrowDeal.nominalAccountId`, `EscrowDeal.amountMinor`, `EscrowDeal.currency`, `EscrowDeal.platformFeeMinor`, `EscrowDeal.netPayoutMinor`, `EscrowDeal.status`, `EscrowDeal.heldAt`, `EscrowDeal.releasedAt`, `EscrowDeal.failureReason`, `EscrowDeal.createdAt`, `EscrowDeal.updatedAt`
- [X] T017 [P] Add escrow/payment status event domain model in `apps/backend/src/core/domain/Payment/payment-deal-status-event.entity.ts` and `apps/backend/src/core/domain/Payment/payment-deal-status-event.entity.types.ts` covering `data-model.md` fields `PaymentDealStatusEvent.id`, `PaymentDealStatusEvent.dealId`, `PaymentDealStatusEvent.actorId`, `PaymentDealStatusEvent.fromStatus`, `PaymentDealStatusEvent.toStatus`, `PaymentDealStatusEvent.reason`, `PaymentDealStatusEvent.occurredAt`
- [ ] T018 [P] Extend core ports for escrow lifecycle in `apps/backend/src/core/ports/task-repository.port.ts`, `apps/backend/src/core/ports/task-response-repository.port.ts`, `apps/backend/src/core/ports/payment-repository.port.ts`, and `apps/backend/src/core/ports/beneficiary-registry.port.ts`
- [ ] T019 [P] Update TypeORM entities/schemas/mappers for Task and TaskResponse status events in `apps/backend/src/infrastructure/adapters/database/entities/task.entity.ts`, `apps/backend/src/infrastructure/adapters/database/entities/task-response.entity.ts`, `apps/backend/src/infrastructure/adapters/database/entities/task-response-status-event.entity.ts`, `apps/backend/src/infrastructure/adapters/database/schemas/task.schema.ts`, `apps/backend/src/infrastructure/adapters/database/schemas/task-response.schema.ts`, `apps/backend/src/infrastructure/adapters/database/schemas/task-response-status-event.schema.ts`, and corresponding mappers under `apps/backend/src/infrastructure/adapters/database/mappers/`
- [ ] T020 [P] Update TypeORM entities/schemas/mappers for PaymentDeal escrow fields in `apps/backend/src/infrastructure/adapters/database/entities/payment-deal.entity.ts`, `apps/backend/src/infrastructure/adapters/database/entities/payment-deal-status-event.entity.ts`, `apps/backend/src/infrastructure/adapters/database/schemas/payment-deal.schema.ts`, `apps/backend/src/infrastructure/adapters/database/schemas/payment-deal-status-event.schema.ts`, and corresponding mappers under `apps/backend/src/infrastructure/adapters/database/mappers/`
- [ ] T021 Update repository implementations and UoW staging for new fields/events in `apps/backend/src/infrastructure/adapters/database/repositories/task.repository.ts`, `apps/backend/src/infrastructure/adapters/database/repositories/task-response.repository.ts`, `apps/backend/src/infrastructure/adapters/database/repositories/payment-deal.repository.ts`, and `apps/backend/src/infrastructure/adapters/database/unit-of-work/typeorm-unit-of-work.ts`
- [ ] T022 [P] Extend cache key registry and invalidation subscribers for task/proposal read models in `apps/backend/src/core/domain/Shared/cache-key-registry.ts` and `apps/backend/src/infrastructure/adapters/cache/cache-invalidation.subscriber.ts` while keeping financial deal status uncached
- [ ] T023 [P] Add/update backend localized error mappings for task/proposal/escrow lifecycle codes in `apps/backend/src/presentation/locales/en.ts`, `apps/backend/src/presentation/locales/ru.ts`, and `apps/backend/src/presentation/http/filters/all-exceptions.filter.ts`
- [ ] T024 Wire Nest module/provider exports for new repositories/use-case dependencies in `apps/backend/src/modules/task.module.ts`, `apps/backend/src/modules/task-response.module.ts`, `apps/backend/src/modules/payments.module.ts`, and `apps/backend/src/infrastructure/infrastructure.module.ts`

**Checkpoint**: Shared contracts, migrations, domain models, repositories, and DI are ready; user stories can proceed.

---

## Phase 3: User Story 1 - Publish a Task (Priority: P1) 🎯 MVP

**Goal**: Customer can create draft tasks, edit/publish/cancel them, and see published tasks in list/detail views.

**Independent Test**: Create a draft task, update it, publish it, verify it appears in task list/detail as `OPEN`, and verify invalid/unauthorized edits are rejected.

### Implementation for User Story 1

- [ ] T025 [P] [US1] Implement create-draft-task use case in `apps/backend/src/core/use-cases/task/create-task.use-case.ts` covering `data-model.md` fields `Task.title`, `Task.description`, `Task.budgetMinor`, `Task.currency`, `Task.deadlineAt`, `Task.status`
- [ ] T026 [P] [US1] Implement update-draft-task and publish-task use cases in `apps/backend/src/core/use-cases/task/update-task.use-case.ts` and `apps/backend/src/core/use-cases/task/publish-task.use-case.ts` covering `data-model.md` fields `Task.status`, `Task.publishedAt`, `Task.deadlineAt`
- [ ] T027 [P] [US1] Implement cancel-task-before-hold use case in `apps/backend/src/core/use-cases/task/cancel-task.use-case.ts` covering `data-model.md` fields `Task.status`, `Task.cancelledAt`
- [ ] T028 [US1] Update task list/detail query use cases and filters in `apps/backend/src/core/use-cases/task/list-tasks.use-case.ts` and `apps/backend/src/core/use-cases/task/get-task-detail.use-case.ts` covering `data-model.md` fields `Task.status`, `Task.ownerId`, `Task.budgetMinor`, `Task.deadlineAt`
- [ ] T029 [US1] Add/extend task presentation DTOs and mapper for lifecycle fields in `apps/backend/src/presentation/http/dto/task/` and `apps/backend/src/presentation/mappers/task.mapper.ts` covering `data-model.md` fields `Task.status`, `Task.publishedAt`, `Task.reviewSubmittedAt`, `Task.completedAt`, `Task.cancelledAt`
- [ ] T030 [US1] Implement task lifecycle endpoints in `apps/backend/src/presentation/http/controllers/task.controller.ts` for create, update, publish, cancel, list, and detail per `contracts/tasks-api.md`
- [ ] T031 [P] [US1] Update web task API/query hooks for draft/publish/cancel/list flows in `apps/web/src/entities/task/api/task-api.ts` and `apps/web/src/features/tasks/api/use-tasks.ts`
- [ ] T032 [P] [US1] Update web task form/list/detail widgets for draft/published lifecycle in `apps/web/src/widgets/tasks/ui/task-form.tsx`, `apps/web/src/widgets/tasks/ui/task-list.tsx`, and `apps/web/src/widgets/tasks/ui/task-search.tsx`
- [ ] T033 [US1] Update web task routes/pages for create/detail/mine flows in `apps/web/src/app/tasks/new/page.tsx`, `apps/web/src/app/tasks/page.tsx`, and `apps/web/src/app/tasks/mine/page.tsx`
- [ ] T034 [P] [US1] Update mobile task API/query hooks for draft/publish/cancel/list flows in `apps/mobile/src/entities/task/api/task-api.ts` and `apps/mobile/src/features/tasks/api/use-tasks.ts`
- [ ] T035 [US1] Update mobile task screens for create/search/my-tasks/detail flows in `apps/mobile/src/screens/tasks/task-form-screen.tsx`, `apps/mobile/src/screens/tasks/task-search-screen.tsx`, `apps/mobile/src/screens/tasks/my-tasks-screen.tsx`, and `apps/mobile/src/screens/tasks/tasks-screen.tsx`

**Checkpoint**: US1 is independently functional and demoable as task publication MVP.

---

## Phase 4: User Story 2 - Submit and Review Proposals (Priority: P1)

**Goal**: Verified performers can submit proposals to published tasks; owners can review proposals; duplicate/invalid submissions are blocked.

**Independent Test**: With a published task and verified performer beneficiary, submit proposal, list proposals as owner, verify duplicate active proposal and unverified beneficiary are rejected.

### Implementation for User Story 2

- [ ] T036 [P] [US2] Implement beneficiary-readiness check service/use-case in `apps/backend/src/core/use-cases/task-response/check-performer-beneficiary-readiness.use-case.ts` covering `data-model.md` fields `BeneficiaryProfile.id`, `BeneficiaryProfile.userId`, `BeneficiaryProfile.subjectType`, `BeneficiaryProfile.requisites`, `BeneficiaryProfile.verificationStatus`, `BeneficiaryProfile.providerExternalId`
- [ ] T037 [P] [US2] Implement submit-proposal use case with duplicate/eligibility guards in `apps/backend/src/core/use-cases/task-response/submit-task-response.use-case.ts` covering `data-model.md` fields `Proposal.taskId`, `Proposal.performerId`, `Proposal.message`, `Proposal.proposedPriceMinor`, `Proposal.proposedCompletionAt`, `Proposal.status`, `Proposal.submittedAt`
- [ ] T038 [P] [US2] Implement update/withdraw proposal use cases in `apps/backend/src/core/use-cases/task-response/update-task-response.use-case.ts` and `apps/backend/src/core/use-cases/task-response/withdraw-task-response.use-case.ts` covering `data-model.md` fields `Proposal.status`, `Proposal.updatedAt`, `Proposal.decidedAt`
- [ ] T039 [US2] Implement proposal list/detail use cases for owner and performer in `apps/backend/src/core/use-cases/task-response/list-task-responses.use-case.ts` and `apps/backend/src/core/use-cases/task-response/list-my-task-responses.use-case.ts` covering `data-model.md` fields `Proposal.status`, `Proposal.performerId`, `Proposal.taskId`
- [ ] T040 [US2] Add proposal status-event persistence in `apps/backend/src/core/use-cases/task-response/task-response-status-event.helpers.ts` and `apps/backend/src/infrastructure/adapters/database/repositories/task-response.repository.ts` covering `data-model.md` fields `ProposalStatusEvent.proposalId`, `ProposalStatusEvent.actorId`, `ProposalStatusEvent.fromStatus`, `ProposalStatusEvent.toStatus`, `ProposalStatusEvent.reason`, `ProposalStatusEvent.occurredAt`
- [ ] T041 [US2] Update proposal DTOs/mapper/controller endpoints in `apps/backend/src/presentation/http/dto/task-response/`, `apps/backend/src/presentation/mappers/task-response.mapper.ts`, and `apps/backend/src/presentation/http/controllers/task-response.controller.ts` per `contracts/proposals-api.md`
- [ ] T042 [P] [US2] Update web proposal API/query hooks in `apps/web/src/entities/task-response/api/task-response-api.ts` and `apps/web/src/features/task-responses/api/use-task-responses.ts`
- [ ] T043 [US2] Update web proposal submit/list/review widgets and pages in `apps/web/src/widgets/task-responses/ui/response-form.tsx`, `apps/web/src/widgets/task-responses/ui/response-list.tsx`, `apps/web/src/widgets/task-responses/ui/response-review.tsx`, and `apps/web/src/app/tasks/[taskId]/responses/page.tsx`
- [ ] T044 [P] [US2] Update mobile proposal API/query hooks in `apps/mobile/src/entities/task-response/api/task-response-api.ts` and `apps/mobile/src/features/task-responses/api/use-task-responses.ts`
- [ ] T045 [US2] Update mobile proposal screens in `apps/mobile/src/screens/task-responses/response-form-screen.tsx`, `apps/mobile/src/screens/task-responses/my-responses-screen.tsx`, and `apps/mobile/src/screens/task-responses/owner-responses-screen.tsx`

**Checkpoint**: US2 is independently functional; proposals can be created/reviewed without escrow selection.

---

## Phase 5: User Story 3 - Select Performer and Hold Escrow (Priority: P1)

**Goal**: Owner selects one proposal; task/proposals/deal hold update atomically; gateway failure leaves no partial state.

**Independent Test**: Select a proposal for an OPEN task and verify IN_PROGRESS task, ACCEPTED selected proposal, REJECTED others, HELD escrow deal; simulate hold failure and verify rollback.

### Implementation for User Story 3

- [ ] T046 [P] [US3] Implement escrow deal creation/hold domain helpers in `apps/backend/src/core/domain/Payment/payment-deal.entity.helpers.ts` and `apps/backend/src/core/domain/Payment/payment-idempotency.helpers.ts` covering `data-model.md` fields `EscrowDeal.amountMinor`, `EscrowDeal.currency`, `EscrowDeal.platformFeeMinor`, `EscrowDeal.netPayoutMinor`, `EscrowDeal.status`, `EscrowDeal.heldAt`
- [ ] T047 [US3] Implement select-proposal-and-hold use case with single UoW transaction in `apps/backend/src/core/use-cases/task-response/select-task-response.use-case.ts` covering `data-model.md` fields `Task.status`, `Task.selectedProposalId`, `Task.selectedPerformerId`, `Task.escrowDealId`, `Proposal.status`, `Proposal.decidedAt`, `EscrowDeal.taskId`, `EscrowDeal.proposalId`, `EscrowDeal.customerId`, `EscrowDeal.performerId`, `EscrowDeal.beneficiaryId`, `EscrowDeal.status`
- [ ] T048 [US3] Integrate mock gateway hold and idempotent payment operation persistence in `apps/backend/src/core/use-cases/payment/hold-deal.use-case.ts` and `apps/backend/src/infrastructure/adapters/payment/payment-gateway.adapter.ts` covering `data-model.md` fields `EscrowDeal.status`, `EscrowDeal.heldAt`, `EscrowDeal.failureReason`
- [ ] T049 [US3] Persist task/proposal/deal status events and post-commit domain events in `apps/backend/src/core/use-cases/task-response/select-task-response.use-case.ts`, `apps/backend/src/core/domain/Task/task-events.helpers.ts`, and `apps/backend/src/core/domain/Payment/payment-events.ts` covering `data-model.md` fields `TaskStatusEvent.*`, `ProposalStatusEvent.*`, `PaymentDealStatusEvent.*`
- [ ] T050 [US3] Add selection endpoint and DTOs in `apps/backend/src/presentation/http/controllers/task-response.controller.ts`, `apps/backend/src/presentation/http/dto/task-response/`, and `apps/backend/src/presentation/mappers/task-response.mapper.ts` per `contracts/proposals-api.md`
- [ ] T051 [P] [US3] Update web selection flow and deal summary rendering in `apps/web/src/features/task-responses/api/use-task-responses.ts`, `apps/web/src/widgets/task-responses/ui/response-review.tsx`, and `apps/web/src/entities/agreement/api/agreement-api.ts`
- [ ] T052 [P] [US3] Update mobile selection flow and deal summary rendering in `apps/mobile/src/features/task-responses/api/use-task-responses.ts`, `apps/mobile/src/screens/task-responses/owner-responses-screen.tsx`, and `apps/mobile/src/entities/agreement/api/agreement-api.ts`
- [ ] T053 [US3] Add escrow read-model endpoint/DTO for task detail in `apps/backend/src/presentation/http/controllers/payment.controller.ts`, `apps/backend/src/presentation/http/dto/payment/`, and `apps/backend/src/presentation/mappers/payment.mapper.ts` per `contracts/escrow-api.md`

**Checkpoint**: US3 is independently functional; selection creates held escrow atomically or rolls back.

---

## Phase 6: User Story 4 - Complete Work and Release Escrow (Priority: P1)

**Goal**: Performer submits review; owner confirms completion; escrow release/split/payout and task completion are atomic and refresh views.

**Independent Test**: Move IN_PROGRESS task to REVIEW, confirm completion, verify COMPLETED task + PAID/released deal + split record + refreshed views; simulate release failure and verify rollback.

### Implementation for User Story 4

- [ ] T054 [P] [US4] Implement submit-for-review use case in `apps/backend/src/core/use-cases/task/submit-task-for-review.use-case.ts` covering `data-model.md` fields `Task.status`, `Task.reviewSubmittedAt`, `Task.selectedPerformerId`
- [ ] T055 [P] [US4] Implement complete-task-and-release use case with single UoW transaction in `apps/backend/src/core/use-cases/task/complete-task.use-case.ts` covering `data-model.md` fields `Task.status`, `Task.completedAt`, `EscrowDeal.status`, `EscrowDeal.releasedAt`, `EscrowDeal.platformFeeMinor`, `EscrowDeal.netPayoutMinor`
- [ ] T056 [US4] Integrate gateway split/payout release flow and idempotency in `apps/backend/src/core/use-cases/payment/release-deal.use-case.ts`, `apps/backend/src/core/use-cases/payment/split-deal.use-case.ts`, `apps/backend/src/core/use-cases/payment/payout-deal.use-case.ts`, and `apps/backend/src/infrastructure/adapters/payment/payment-gateway.adapter.ts` covering `data-model.md` fields `EscrowDeal.status`, `EscrowDeal.releasedAt`, `EscrowDeal.failureReason`
- [ ] T057 [US4] Persist completion/release status events and post-commit cache invalidation events in `apps/backend/src/core/use-cases/task/complete-task.use-case.ts`, `apps/backend/src/infrastructure/adapters/cache/cache-invalidation.subscriber.ts`, and `apps/backend/src/core/domain/Payment/payment-events.ts` covering `data-model.md` fields `TaskStatusEvent.*`, `PaymentDealStatusEvent.*`, `LifecycleEvent.eventType`, `LifecycleEvent.aggregateType`, `LifecycleEvent.aggregateId`, `LifecycleEvent.payload`, `LifecycleEvent.occurredAt`, `LifecycleEvent.correlationId`
- [ ] T058 [US4] Add review/complete endpoints and DTOs in `apps/backend/src/presentation/http/controllers/task.controller.ts`, `apps/backend/src/presentation/http/controllers/payment.controller.ts`, `apps/backend/src/presentation/http/dto/task/`, `apps/backend/src/presentation/http/dto/payment/`, and related mappers per `contracts/tasks-api.md` and `contracts/escrow-api.md`
- [ ] T059 [P] [US4] Update web task/agreement progress UI for review/complete/release states in `apps/web/src/features/tasks/api/use-tasks.ts`, `apps/web/src/widgets/agreements/ui/agreement-progress.tsx`, and `apps/web/src/entities/deal/api/deal-api.ts`
- [ ] T060 [P] [US4] Update mobile task/agreement progress UI for review/complete/release states in `apps/mobile/src/features/tasks/api/use-tasks.ts`, `apps/mobile/src/screens/agreements/agreement-progress-screen.tsx`, and `apps/mobile/src/entities/deal/api/deal-api.ts`

**Checkpoint**: US4 is independently functional; completion releases escrow atomically or rolls back.

---

## Phase 7: User Story 5 - Browse and Track Tasks (Priority: P2)

**Goal**: Users can browse/filter/paginate tasks and view status/escrow summaries with fresh data after lifecycle changes.

**Independent Test**: Create tasks across statuses, query list with pagination/filters, verify `{data,meta}` and filter behavior; verify detail views refresh after status changes.

### Implementation for User Story 5

- [ ] T061 [P] [US5] Extend task list query DTO/schema/repository filters in `packages/shared/src/schemas/task.ts`, `apps/backend/src/presentation/http/dto/task/`, and `apps/backend/src/infrastructure/adapters/database/repositories/task.repository.ts` covering `data-model.md` fields `Task.status`, `Task.ownerId`, `Task.budgetMinor`, `Task.deadlineAt`
- [ ] T062 [US5] Implement paginated/filterable task list and detail read models in `apps/backend/src/core/use-cases/task/list-tasks.use-case.ts`, `apps/backend/src/core/use-cases/task/get-task-detail.use-case.ts`, and `apps/backend/src/presentation/mappers/task.mapper.ts` covering `data-model.md` fields `Task.status`, `Task.selectedPerformerId`, `Task.escrowDealId`
- [ ] T063 [US5] Add/adjust list and detail endpoints for pagination/filter validation in `apps/backend/src/presentation/http/controllers/task.controller.ts` per `contracts/tasks-api.md`
- [ ] T064 [P] [US5] Update web task query keys, invalidation, and filter UI for lifecycle states in `apps/web/src/shared/query/query-key.factory.ts`, `apps/web/src/shared/query/invalidation.ts`, `apps/web/src/widgets/tasks/ui/task-search.tsx`, and `apps/web/src/widgets/tasks/ui/task-list.tsx`
- [ ] T065 [P] [US5] Update mobile task query keys, invalidation, and screens for lifecycle states in `apps/mobile/src/shared/query/query-key.factory.ts`, `apps/mobile/src/shared/query/invalidation.ts`, `apps/mobile/src/screens/tasks/tasks-screen.tsx`, and `apps/mobile/src/screens/tasks/my-tasks-screen.tsx`
- [ ] T066 [US5] Add task detail escrow summary consumption in `apps/web/src/widgets/tasks/ui/task-list.tsx`, `apps/web/src/app/tasks/page.tsx`, `apps/mobile/src/screens/tasks/tasks-screen.tsx`, and `apps/mobile/src/screens/tasks/my-tasks-screen.tsx`

**Checkpoint**: US5 is independently functional; task discovery and tracking reflect lifecycle changes.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final hardening, docs, and end-to-end validation across stories.

- [ ] T067 [P] Update Swagger/OpenAPI decorators and contract tests for new endpoints in `apps/backend/src/presentation/http/controllers/task.controller.ts`, `apps/backend/src/presentation/http/controllers/task-response.controller.ts`, `apps/backend/src/presentation/http/controllers/payment.controller.ts`, and `apps/backend/tests/contract/swagger.test.ts`
- [ ] T068 [P] Add/adjust backend unit and integration tests for atomic rollback/idempotency in `apps/backend/tests/unit/` and `apps/backend/tests/integration/` covering selection hold and completion release failures
- [ ] T069 [P] Update shared contract exports and quickstart validation notes in `packages/shared/src/index.ts`, `specs/003-task-escrow-lifecycle/quickstart.md`, and `specs/003-task-escrow-lifecycle/contracts/`
- [ ] T070 Run full quality gates and fix issues: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm build`, `pnpm test`, `pnpm test:integration`, `pnpm migration:run` (repo root `package.json`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1: Setup** — no dependencies.
- **Phase 2: Foundational** — depends on Phase 1; blocks all user stories.
- **Phase 3-7: User Stories** — depend on Phase 2; proceed in priority order or parallel where staffed.
- **Phase 8: Polish** — depends on desired user stories being complete.

### User Story Dependencies

- **US1 (P1)**: Starts after Foundational; no dependency on other stories.
- **US2 (P1)**: Starts after Foundational; integrates with published tasks from US1 but remains independently testable with seeded published task.
- **US3 (P1)**: Depends on US1/US2 data flow (published task + proposal) and Foundational payment extensions.
- **US4 (P1)**: Depends on US3 escrow-held state; independently testable with seeded IN_PROGRESS task + HELD deal.
- **US5 (P2)**: Depends on Foundational query/pagination work; can be validated with seeded lifecycle states and benefits from US1-US4 completion.

### Dependency Graph

```text
Phase 1 Setup
  -> Phase 2 Foundational
    -> US1 (Publish Task)
      -> US2 (Proposals)
        -> US3 (Select + Hold Escrow)
          -> US4 (Review + Complete + Release)
    -> US5 (Browse/Track) after Foundational; best after US1-US4 data exists
US1-US5 -> Phase 8 Polish
```

---

## Parallel Execution Examples

### User Story 1

```bash
Task: "T025 [US1] Create draft task use case in apps/backend/src/core/use-cases/task/create-task.use-case.ts"
Task: "T026 [US1] Update/publish use cases in apps/backend/src/core/use-cases/task/update-task.use-case.ts and publish-task.use-case.ts"
Task: "T031 [US1] Web task API/query hooks in apps/web/src/entities/task/api/task-api.ts and apps/web/src/features/tasks/api/use-tasks.ts"
Task: "T034 [US1] Mobile task API/query hooks in apps/mobile/src/entities/task/api/task-api.ts and apps/mobile/src/features/tasks/api/use-tasks.ts"
```

### User Story 2

```bash
Task: "T036 [US2] Beneficiary readiness use case in apps/backend/src/core/use-cases/task-response/check-performer-beneficiary-readiness.use-case.ts"
Task: "T037 [US2] Submit proposal use case in apps/backend/src/core/use-cases/task-response/submit-task-response.use-case.ts"
Task: "T042 [US2] Web proposal API/hooks in apps/web/src/entities/task-response/api/task-response-api.ts and apps/web/src/features/task-responses/api/use-task-responses.ts"
Task: "T044 [US2] Mobile proposal API/hooks in apps/mobile/src/entities/task-response/api/task-response-api.ts and apps/mobile/src/features/task-responses/api/use-task-responses.ts"
```

### User Story 3

```bash
Task: "T046 [US3] Escrow deal helpers in apps/backend/src/core/domain/Payment/payment-deal.entity.helpers.ts"
Task: "T051 [US3] Web selection flow in apps/web/src/features/task-responses/api/use-task-responses.ts and apps/web/src/widgets/task-responses/ui/response-review.tsx"
Task: "T052 [US3] Mobile selection flow in apps/mobile/src/features/task-responses/api/use-task-responses.ts and apps/mobile/src/screens/task-responses/owner-responses-screen.tsx"
```

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: US1.
4. **STOP and VALIDATE** US1 independently via quickstart draft/publish flow.
5. Demo/deploy MVP if ready.

### Incremental Delivery

1. Setup + Foundational → stable base.
2. US1 → publishable tasks.
3. US2 → proposals from verified performers.
4. US3 → atomic selection + escrow hold.
5. US4 → review + atomic completion/release.
6. US5 → discovery/tracking polish.
7. Polish phase → contracts/tests/gates.

### Parallel Team Strategy

1. Team completes Setup + Foundational together.
2. After Foundational: one developer takes backend domain/use-cases, one takes web, one takes mobile, coordinating on shared contracts.
3. US3/US4 atomic flows should be owned by a backend-focused pair/reviewer due rollback/idempotency risk.

## Notes

- `[P]` tasks touch different files and have no incomplete dependency.
- User-story labels are required only in story phases.
- Keep PaymentDeal/escrow financial status authoritative in DB; do not cache financial deal statuses.
- All new endpoints must use shared Zod DTOs, typed localized errors, session auth, and `{data,meta}` for collections.
- Selection (US3) and completion (US4) must be atomic UoW flows with post-commit domain events/cache invalidation.