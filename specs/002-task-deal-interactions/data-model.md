# Data Model: Task and Deal Interactions

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) |
**Research**: [research.md](./research.md)

Canonical field names below are used by domain models, shared DTOs and HTTP
contracts. Persistence entities use the snake_case column names shown in the
table sections and are converted through explicit backend mappers. All
timestamps are UTC ISO 8601 strings with second precision.

## Entity Relationships

```text
User (existing)
  ├── owns ──────────────── Task
  ├── submits ───────────── TaskResponse
  ├── is customer of ────── Agreement
  ├── is performer of ───── Agreement
  └── authors ───────────── ConversationMessage

Task
  ├── has ───────────────── TaskResponse (many, one per performer)
  ├── has ───────────────── TaskStatusEvent (many, append-only)
  └── yields ────────────── Agreement (zero or one)

TaskResponse
  └── is selected by ────── Agreement (zero or one)

Agreement
  ├── has ───────────────── AgreementStatusEvent (many, append-only)
  └── optionally references PaymentDeal (existing, read-only opaque link)

ConversationMessage
  └── targets ───────────── Task OR Agreement (polymorphic, application-validated)
```

`TaskCategory` is a constant tuple, not a table. User display names use the
existing account email in this release; no new profile fields are added.

## Task

**Domain entity**: `Task` in `apps/backend/src/core/domain/Task/task.entity.ts`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | UUID string | Yes | Generated at creation |
| `ownerId` | UUID string | Yes | Existing `User.id` |
| `title` | string | Yes | Trimmed, 3-120 chars |
| `description` | string | Yes | Trimmed, 10-5000 chars |
| `category` | `TaskCategory` | Yes | One of the fixed six categories |
| `budgetMinor` | positive safe integer | Yes | Minor units of `RUB` |
| `currency` | `'RUB'` | Yes | Fixed by research R1 |
| `deadlineAt` | UTC date-time string | Yes | Must be in the future |
| `status` | `TaskStatus` | Yes | Defaults to `DRAFT` |
| `publishedAt` | UTC date-time string or null | No | Set on first publish |
| `createdAt` | UTC date-time string | Yes | Immutable |
| `updatedAt` | UTC date-time string | Yes | Changes with every mutation |

**Persistence**: table `tasks`, columns `id`, `owner_id`, `title`, `description`,
`category`, `budget_minor`, `currency`, `deadline_at`, `status`, `published_at`,
`created_at`, `updated_at`.

**Indexes**: `(owner_id, status)`, `(status, category, deadline_at)`.

**Validation rules**:

- Owner must be an existing signed-in user.
- Unknown category, non-positive budget, empty title/description and past or
  invalid `deadlineAt` are rejected with field-specific typed errors.
- Only the owner may publish, edit, close or cancel.
- Draft tasks are owner-only; Open tasks are visible to signed-in users.
- Responses are accepted only while status is `OPEN` and `deadlineAt` is future.

**State transitions**:

| From | To | Trigger |
|------|----|---------|
| `DRAFT` | `OPEN` | Owner publishes |
| `DRAFT` | `CANCELLED` | Owner cancels before publishing |
| `OPEN` | `IN_DEAL` | Owner accepts a response and creates an agreement |
| `OPEN` | `CLOSED` | Owner closes with no agreement |
| `OPEN` | `CANCELLED` | Owner cancels with no agreement |
| `IN_DEAL` | `CLOSED` | Agreement completes or is cancelled |
| `CLOSED`, `CANCELLED` | none | Terminal |

Every transition appends a `TaskStatusEvent` inside the same Unit of Work.

## TaskResponse

**Domain entity**: `TaskResponse` in
`apps/backend/src/core/domain/TaskResponse/task-response.entity.ts`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | UUID string | Yes | Generated at submission |
| `taskId` | UUID string | Yes | Target `Task.id` |
| `performerId` | UUID string | Yes | Existing `User.id`, not the task owner |
| `proposedPriceMinor` | positive safe integer | Yes | Minor units of `RUB` |
| `proposedCompletionAt` | UTC date-time string | Yes | Must be in the future |
| `message` | string | Yes | Trimmed, 1-2000 chars |
| `status` | `TaskResponseStatus` | Yes | Defaults to `SUBMITTED` |
| `submittedAt` | UTC date-time string | Yes | Immutable |
| `updatedAt` | UTC date-time string | Yes | Changes on update/status change |

**Persistence**: table `task_responses`, columns `id`, `task_id`,
`performer_id`, `proposed_price_minor`, `proposed_completion_at`, `message`,
`status`, `submitted_at`, `updated_at`.

**Constraints and indexes**: unique `(task_id, performer_id)`; indexes
`(task_id, status)` and `(performer_id, status)`.

**Validation rules**:

- Target task must be `OPEN`, not owned by the performer, and not past its
  deadline.
- One row per performer per task; updates mutate that row and set status
  `UPDATED`.
- Withdraw is allowed only from `SUBMITTED` or `UPDATED` while the task is
  `OPEN`.
- Accept/reject is allowed only by the task owner, from `SUBMITTED` or `UPDATED`.
- `WITHDRAWN`, `ACCEPTED` and `REJECTED` are terminal.

**State transitions**:

| From | To | Trigger |
|------|----|---------|
| `SUBMITTED` | `UPDATED` | Performer updates terms/message |
| `SUBMITTED`/`UPDATED` | `WITHDRAWN` | Performer withdraws |
| `SUBMITTED`/`UPDATED` | `ACCEPTED` | Owner accepts and creates agreement |
| `SUBMITTED`/`UPDATED` | `REJECTED` | Owner rejects |

## Agreement

**Domain entity**: `Agreement` in
`apps/backend/src/core/domain/Agreement/agreement.entity.ts`

This is the user-facing deal/agreement. It is not a `PaymentDeal`.

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | UUID string | Yes | Generated at creation |
| `reference` | string | Yes | `AGR-<YYYY>-<first 8 of id uppercase>`, unique |
| `taskId` | UUID string | Yes | Source task, unique across agreements |
| `responseId` | UUID string | Yes | Selected response, unique across agreements |
| `customerId` | UUID string | Yes | Task owner |
| `performerId` | UUID string | Yes | Response author |
| `scope` | string | Yes | Trimmed, 1-5000 chars |
| `responsePriceMinor` | positive safe integer | Yes | Snapshot of original proposal |
| `responseCompletionAt` | UTC date-time string | Yes | Snapshot of original proposal |
| `responseMessage` | string | Yes | Snapshot, 1-2000 chars |
| `amountMinor` | positive safe integer | Yes | Final agreed amount |
| `currency` | `'RUB'` | Yes | Fixed by research R1 |
| `completionTargetAt` | UTC date-time string | Yes | Final agreed target, future |
| `status` | `AgreementStatus` | Yes | Defaults to `PENDING_CONFIRMATION` |
| `customerConfirmedAt` | UTC date-time string or null | No | Set by customer confirmation |
| `performerConfirmedAt` | UTC date-time string or null | No | Set by performer confirmation |
| `completionSubmittedAt` | UTC date-time string or null | No | Set by performer |
| `completedAt` | UTC date-time string or null | No | Set after customer accepts completion |
| `cancelledAt` | UTC date-time string or null | No | Set on cancellation |
| `cancellationReason` | string or null | No | Required for cancellation/rejection |
| `paymentDealId` | UUID string or null | No | Opaque optional link, never written by this feature |
| `createdAt` | UTC date-time string | Yes | Immutable |
| `updatedAt` | UTC date-time string | Yes | Changes with every mutation |

**Persistence**: table `agreements` with snake_case columns matching the fields
above. `payment_deal_id` is nullable, references `payment_deals(id)` when
present and uses `ON DELETE SET NULL`.

**Constraints and indexes**: unique `(task_id)`, unique `(response_id)`, unique
`reference`; indexes `(customer_id, status)`, `(performer_id, status)`.

**Validation rules**:

- Only the task owner may create an agreement, and only from an `ACCEPTED`
  response belonging to that task.
- Customer and performer are fixed from task ownership and response authorship;
  callers cannot override them.
- Final amount must be positive; final completion target must be future; scope
  and cancellation reason constraints are enforced by shared schemas.
- Both parties must confirm final terms before `ACTIVE`.
- Rejecting pending terms cancels the agreement with a reason.
- Completion requires performer submission followed by customer acceptance.
- Either party may cancel a `PENDING_CONFIRMATION` or `ACTIVE` agreement with a
  reason; terminal states are immutable except for reading.
- No agreement use case reads or writes payment gateway, beneficiary or payment
  repository ports.

**State transitions**:

| From | To | Trigger |
|------|----|---------|
| `PENDING_CONFIRMATION` | `ACTIVE` | Both confirmation timestamps are present |
| `PENDING_CONFIRMATION` | `CANCELLED` | Either party rejects or cancels with reason |
| `ACTIVE` | `COMPLETED` | Performer submits completion and customer accepts |
| `ACTIVE` | `CANCELLED` | Either party cancels with reason |
| `COMPLETED`, `CANCELLED` | none | Terminal |

Every transition appends an `AgreementStatusEvent` inside the same Unit of Work.

## StatusEvent Value Object and Tables

**Shared value object**: `StatusEvent` in
`apps/backend/src/core/domain/Shared/status-event.ts`

| Field | Type | Notes |
|-------|------|-------|
| `fromStatus` | string or null | Null on creation |
| `toStatus` | string | Literal status value |
| `actorId` | UUID string | User who caused the change |
| `reason` | string or null | Required for cancellation/rejection |
| `occurredAt` | UTC date-time string | Immutable |

Two aggregate-specific persistent forms reuse this shape:

| Table | Extra columns | Indexes |
|-------|---------------|---------|
| `task_status_events` | `id`, `task_id`, plus value-object fields | `(task_id, occurred_at)` |
| `agreement_status_events` | `id`, `agreement_id`, plus value-object fields | `(agreement_id, occurred_at)` |

Status events are append-only and created in the same transaction as the
status change. They are the authoritative readable history for FR-016, FR-029
and SC-014. They contain no message text, scope text, money values or session
identifiers.

## ConversationMessage

**Domain entity**: `ConversationMessage` in
`apps/backend/src/core/domain/Conversation/conversation-message.entity.ts`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | UUID string | Yes | Generated at posting |
| `targetType` | `'TASK' \| 'AGREEMENT'` | Yes | Conversation discriminator |
| `targetId` | UUID string | Yes | Task or agreement id |
| `authorId` | UUID string | Yes | Existing `User.id` |
| `body` | string | Yes | Trimmed, 1-2000 chars, immutable |
| `createdAt` | UTC date-time string | Yes | Immutable |

**Persistence**: table `conversation_messages`, columns `id`, `target_type`,
`target_id`, `author_id`, `body`, `created_at`. Index:
`(target_type, target_id, created_at)`. No database foreign key is added for the
polymorphic target; existence and authorization are validated in use cases.

**Visibility rules**:

- `TASK`: task owner and users with any response to that task.
- `AGREEMENT`: the two agreement parties only.
- Agreement conversations become read-only when status is `COMPLETED` or
  `CANCELLED`; history remains readable.

Messages are immutable; there are no edit or delete operations in this release.

## Shared Enumerations

| Name | Values |
|------|--------|
| `TaskCategory` | `DEVELOPMENT`, `DESIGN`, `MARKETING`, `COPYWRITING`, `CONSULTING`, `OTHER` |
| `TaskStatus` | `DRAFT`, `OPEN`, `IN_DEAL`, `CLOSED`, `CANCELLED` |
| `TaskResponseStatus` | `SUBMITTED`, `UPDATED`, `WITHDRAWN`, `ACCEPTED`, `REJECTED` |
| `AgreementStatus` | `PENDING_CONFIRMATION`, `ACTIVE`, `COMPLETED`, `CANCELLED` |
| `ConversationTargetType` | `TASK`, `AGREEMENT` |

All enumerations are `as const` tuples in `packages/shared/src/constants/index.ts`
with derived TypeScript unions and matching Zod schemas. Backend status
constants live in sibling `*.constants.ts` files and do not duplicate DTO
definitions.

## Migration Order

Apply after the existing `20261128120700-create-payment-operations.ts` migration:

1. `20261129120100-create-tasks.ts` - `tasks`
2. `20261129120200-create-task-responses.ts` - `task_responses`
3. `20261129120300-create-agreements.ts` - `agreements`
4. `20261129120400-create-task-status-events.ts` - `task_status_events`
5. `20261129120500-create-agreement-status-events.ts` - `agreement_status_events`
6. `20261129120600-create-conversation-messages.ts` - `conversation_messages`

Each timestamped file follows the existing wrapper/migration/constants pattern
and is registered in `apps/backend/src/infrastructure/config/typeorm.config.ts`.

## Non-Persistence Rules

- No new backend cache keys; task, response, agreement, status and conversation
  reads are authoritative from PostgreSQL.
- No payment rows are created, updated or deleted by this feature; the optional
  `paymentDealId` is only a future-facing reference.
- No file attachment, rating, review, dispute, automated matching or separate
  notification entity is introduced.
