# Feature Specification: Task Escrow Lifecycle

**Feature Branch**: `003-task-escrow-lifecycle`  
**Created**: 2026-11-30  
**Status**: Draft  
**Input**: User description: "Реализовать основной бизнес-сценарий платформы: публикация задач, отклики исполнителей и безопасная сделка через номинальный счёт (MockPaymentGateway).

Сценарий работы:
1. Заказчик (User) создаёт задачу (Task): заголовок, описание, бюджет, дедлайн, статус (Draft -> Published -> InProgress -> Review -> Completed / Cancelled).
2. Исполнитель (User с заполненным профилем Beneficiary) отправляет отклик (Response/Proposal) на опубликованную задачу: сопроводительный текст, предложенная цена и срок.
3. Заказчик выбирает одного исполнителя:
   - В рамках единой транзакции (Unit of Work) задача переходит в статус InProgress, выбранный отклик принимается, остальные отклоняются.
   - Вызывается MockPaymentGatewayPort для создания сделки (PaymentDeal) и резервирования (холдирования) суммы на номинальном счёте.
4. Завершение работы:
   - Исполнитель сдаёт задачу (перевод в Review), заказчик подтверждает выполнение (Completed).
   - В транзакции (UoW) вызывается MockPaymentGatewayPort.releaseFunds() для расщепления выплаты бенефициару и комиссии платформы, сбрасывается кэш задачи и списка задач через доменные события.
5. Сформировать REST API эндпоинты (с пагинацией и фильтрацией списка задач) и вынести общие Zod-схемы и DTO в packages/shared."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Publish a Task (Priority: P1)

A customer creates a task with the information needed for performers to evaluate the work, saves it as a draft, and publishes it when ready. Published tasks become visible for performers to browse and respond to.

**Why this priority**: Without a published task there is no marketplace input for responses or escrow deals; this is the entry point of the business flow.

**Independent Test**: Can be fully tested by creating a task as a customer, editing it while draft, publishing it, and verifying that it appears in the task list with the expected status and details.

**Acceptance Scenarios**:

1. **Given** an authenticated customer, **When** they create a task with title, description, budget, and deadline, **Then** the system saves the task in `Draft` status and returns the task details.
2. **Given** a task owned by the customer in `Draft` status, **When** the customer publishes it, **Then** the task becomes `Published`, records publication time, and is visible in the public task list.
3. **Given** a task not owned by the customer, **When** they attempt to edit, publish, or cancel it, **Then** the system denies the action with a clear authorization error.
4. **Given** a task creation or update request with missing or invalid required fields, **When** the request is submitted, **Then** the system rejects it with field-level validation feedback and does not persist partial invalid data.

---

### User Story 2 - Submit and Review Proposals (Priority: P1)

A performer with a completed beneficiary profile browses published tasks and submits a proposal containing a cover message, proposed price, and proposed delivery term. The customer reviews proposals for their task and selects one performer.

**Why this priority**: Proposals connect supply and demand; selecting a proposal is the business decision that triggers the escrow deal.

**Independent Test**: Can be fully tested by publishing a task, submitting proposals from eligible performers, listing proposals for the task owner, and verifying proposal visibility and validation rules.

**Acceptance Scenarios**:

1. **Given** an authenticated performer with a completed beneficiary profile and a `Published` task, **When** they submit a proposal with message, proposed price, and proposed term, **Then** the system records the proposal as pending and links it to the task and performer.
2. **Given** a performer without a completed beneficiary profile, **When** they attempt to submit a proposal, **Then** the system rejects the action and explains that beneficiary profile completion is required.
3. **Given** a task owner, **When** they view proposals for their task, **Then** they see proposal details, performer reference, proposed price, proposed term, submission time, and current proposal status.
4. **Given** a performer who already has an active proposal for a task, **When** they submit another proposal for the same task, **Then** the system prevents duplicate active proposals.

---

### User Story 3 - Select Performer and Hold Escrow (Priority: P1)

When a customer selects a performer, the system atomically moves the task into work, accepts the selected proposal, rejects remaining proposals, and reserves funds through the mock nominal account gateway. If any part of this flow fails, no partial business state is exposed.

**Why this priority**: This is the core trust mechanism of the platform: work starts only when selection and fund reservation are consistent.

**Independent Test**: Can be fully tested by selecting a proposal on a published task and verifying task status, selected/rejected proposal statuses, and created escrow hold; then simulating a gateway failure and verifying no partial state change.

**Acceptance Scenarios**:

1. **Given** a `Published` task with multiple pending proposals, **When** the owner selects one proposal, **Then** the task becomes `InProgress`, the selected proposal becomes `Accepted`, all other pending proposals become `Rejected`, and an escrow deal is created with funds held for the agreed amount.
2. **Given** a proposal selection request, **When** escrow deal creation or fund hold fails, **Then** the task remains `Published`, proposal statuses remain unchanged, and the customer receives a clear actionable error.
3. **Given** a task that is not `Published` or has no selectable pending proposal, **When** the owner attempts selection, **Then** the system rejects the action with a conflict error.
4. **Given** a successful selection, **When** the customer or performer views the task/deal summary, **Then** they can see that work is in progress and escrow is held without seeing internal gateway/provider secrets.

---

### User Story 4 - Complete Work and Release Escrow (Priority: P1)

The performer submits completed work for review, the customer confirms completion, and the system releases escrow funds by splitting payout to the beneficiary and platform commission. Task and task-list views reflect the final state after completion.

**Why this priority**: Completion and payout close the business loop and realize value for both sides.

**Independent Test**: Can be fully tested by moving an in-progress task to review, confirming completion, verifying `Completed` status, released escrow split, and refreshed task views; then simulating release failure and verifying no partial completion.

**Acceptance Scenarios**:

1. **Given** an `InProgress` task assigned to a performer, **When** the performer submits work, **Then** the task becomes `Review` and the submission time is recorded.
2. **Given** a task in `Review`, **When** the customer confirms completion, **Then** the system releases escrow funds, records beneficiary payout and platform commission split, marks the deal released, marks the task `Completed`, and refreshes task/task-list views.
3. **Given** a completion confirmation, **When** escrow release fails, **Then** the task remains `Review`, the deal remains held, and no partial payout is recorded.
4. **Given** a user who is not the assigned performer or task owner, **When** they attempt review submission or completion confirmation, **Then** the system denies the action.

---

### User Story 5 - Browse and Track Tasks (Priority: P2)

Users can browse tasks through paginated and filterable task lists and retrieve task details including current status and relevant proposal/deal summaries based on permissions.

**Why this priority**: Discoverability and tracking are necessary for daily platform use, but they depend on the core lifecycle existing first.

**Independent Test**: Can be fully tested by creating tasks in multiple statuses, querying task lists with page/filter combinations, and verifying stable pagination metadata and permission-appropriate detail visibility.

**Acceptance Scenarios**:

1. **Given** multiple tasks, **When** a user requests the task list with pagination parameters, **Then** the system returns items for the requested page, total count, page size, and total pages.
2. **Given** multiple tasks, **When** a user applies supported filters, **Then** only tasks matching all supplied filters are returned.
3. **Given** an invalid pagination or filter value, **When** the list is requested, **Then** the system returns a validation error without executing an undefined query.
4. **Given** a task detail request, **When** the requester has permission to view the task, **Then** the response includes task lifecycle status and allowed summary information; internal payment provider details are never exposed.

---

### Edge Cases

- What happens when a customer tries to publish a task whose deadline is in the past or missing required fields?
- How does the system handle two customers/operators attempting to select different proposals for the same task concurrently?
- What happens when a performer submits a proposal for their own task?
- How does the system handle a proposal submission after the task has moved out of `Published`?
- What happens when the gateway creates a deal but hold confirmation fails, or returns an ambiguous failure?
- How does the system handle completion confirmation when the task is not in `Review`?
- What happens when a task is cancelled after proposals exist but before escrow hold?
- How does the system handle task-list filtering by status/category/budget/date ranges with empty results?
- What happens when cached task/task-list data is stale after a lifecycle transition?
- How does the system handle requests where a user has an account but no completed beneficiary profile?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow an authenticated customer to create a task with title, description, budget amount, currency, deadline, and initial `Draft` status.
- **FR-002**: System MUST validate task fields before persistence: title and description are required, budget is a positive amount, currency is supported, and deadline is a future date-time.
- **FR-003**: System MUST allow only the task owner to edit draft task details, publish a draft task, or cancel a task before escrow funds are released.
- **FR-004**: System MUST support task lifecycle statuses `Draft`, `Published`, `InProgress`, `Review`, `Completed`, and `Cancelled`, and MUST reject invalid status transitions.
- **FR-005**: System MUST expose published tasks in a task list that supports pagination and filtering; default pagination MUST be deterministic and bounded.
- **FR-006**: System MUST support task-list filters for at least status, owner, budget range, deadline range, and text search over title/description; unsupported filter combinations MUST be rejected with validation errors.
- **FR-007**: System MUST allow an authenticated performer with a completed beneficiary profile to submit a proposal for a `Published` task containing cover message, proposed price, proposed term, and submission timestamp.
- **FR-008**: System MUST prevent a performer from submitting more than one active proposal for the same task and MUST prevent proposal submission for tasks not open for proposals.
- **FR-009**: System MUST allow the task owner to view proposals for their task, including proposal status and proposer-visible business details needed for selection.
- **FR-010**: System MUST allow the task owner to select exactly one pending proposal for a `Published` task.
- **FR-011**: On proposal selection, the system MUST complete task status update, selected proposal acceptance, remaining pending proposal rejection, escrow deal creation, and fund hold as a single atomic business operation; if any step fails, all changes in that operation MUST be rolled back.
- **FR-012**: System MUST create an escrow deal through the mock nominal account gateway during proposal selection, recording task, customer, performer, accepted proposal, held amount, currency, platform commission terms, and deal status.
- **FR-013**: System MUST prevent exposure of internal gateway/provider identifiers, raw gateway payloads, or secret credentials in API responses, logs, and client-visible errors.
- **FR-014**: System MUST allow only the assigned performer to move an `InProgress` task to `Review`.
- **FR-015**: System MUST allow only the task owner to confirm a `Review` task as `Completed`.
- **FR-016**: On completion confirmation, the system MUST complete escrow release, payout/commission split recording, deal completion, and task completion as a single atomic business operation; if release fails, no partial completion state MUST persist.
- **FR-017**: System MUST record business events for key lifecycle changes, including task publication, performer selection/hold, review submission, completion, cancellation, and escrow release/failure outcomes as applicable.
- **FR-018**: System MUST refresh task detail and task-list views after lifecycle changes that affect task visibility or status so users do not see stale lifecycle data.
- **FR-019**: System MUST provide API endpoints for task creation, task update/publish/cancel, task list/detail retrieval, proposal submission/listing, performer selection, review submission, and completion confirmation.
- **FR-020**: System MUST provide shared request/response validation contracts for all new lifecycle endpoints so backend and clients use the same contract source.
- **FR-021**: System MUST return localized, typed error responses for validation, authorization, not-found, conflict/invalid-state, and gateway-unavailable failures.
- **FR-022**: System MUST record an audit-visible history of status transitions for tasks, proposals, and escrow deals, including actor, previous status, next status, and timestamp.
- **FR-023**: System MUST ensure pagination metadata is accurate and stable for the requested sort/filter; page size MUST have a documented maximum limit.

### Key Entities *(include if feature involves data)*

- **Task**: A customer-created work request. Key attributes: owner, title, description, budget amount/currency, deadline, lifecycle status, selected performer/proposal reference, timestamps, and status history.
- **Proposal (Response)**: A performer's offer for a published task. Key attributes: task, performer, cover message, proposed price, proposed term, status, submission/update timestamps, and decision timestamp.
- **Escrow Deal (PaymentDeal)**: A nominal-account escrow record for a selected proposal. Key attributes: task, proposal, customer, performer beneficiary, held amount/currency, platform commission, deal status, hold/release timestamps, and failure/release details.
- **Beneficiary Profile**: Performer payout profile required before submitting proposals or receiving escrow release. Key attributes: owner, completion state, required payout identity fields, verification/readiness status.
- **Task Status Event**: Immutable audit record of task lifecycle transitions. Key attributes: task, actor, previous status, next status, reason/context, timestamp.
- **Lifecycle Event**: Business event emitted after committed lifecycle changes for side effects such as refreshing task views. Key attributes: event type, aggregate id, payload, occurred time, correlation/causation metadata.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of customers can create and publish a valid task in under 3 minutes on first attempt.
- **SC-002**: 100% of proposal-selection attempts either complete all required state changes (task, proposals, escrow hold) or leave no visible partial state after failure.
- **SC-003**: 100% of completion-confirmation attempts either complete all required state changes (release, split record, deal, task) or leave no visible partial state after failure.
- **SC-004**: Users can retrieve the first page of a filtered task list and see correct pagination metadata in under 2 seconds for 95% of requests in the expected operating range.
- **SC-005**: 95% of eligible performers can submit a valid proposal to a published task on first attempt without support intervention.
- **SC-006**: All task and deal lifecycle transitions exposed by the feature are auditable by status history, with no missing actor/timestamp for committed transitions.
- **SC-007**: No client-visible response or error for this feature exposes internal gateway/provider secrets or raw provider payloads during normal and failure scenarios.

## Assumptions

- The feature extends the existing platform identity and beneficiary/payment foundation; users authenticate through existing platform authentication.
- "Mock nominal account gateway" means a mock gateway implementation is used for escrow hold/release behavior in this feature; it follows the same business contract expected from a real gateway.
- A task budget and proposal proposed price use the same supported currency; currency conversion is out of scope.
- Platform commission rate/rules are defined by existing business configuration; if not configured, a default platform commission rule is applied consistently and recorded on the deal.
- "Completed beneficiary profile" means the performer has provided all required beneficiary information needed for escrow release; detailed beneficiary verification workflow is outside this scenario except for readiness checks.
- Task cancellation after funds are held, dispute resolution, arbitration, and partial refunds are out of scope for this lifecycle increment.
- Task list text search is basic contains/keyword matching over title and description; advanced ranking/search infrastructure is out of scope.
- Task detail and task-list views are refreshed after lifecycle changes that affect task visibility or status.