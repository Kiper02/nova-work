# Data Model: Task Escrow Lifecycle

## Overview

This feature extends the existing task/response/agreement/payment foundation. It preserves existing 002 records where possible and adds lifecycle fields needed for draft→published→in-progress→review→completed/cancelled escrow flow.

## Entities

### Task

| Field | Type | Required | Notes |
|---|---|---:|---|
| id | UUID | yes | Primary key |
| ownerId | UUID | yes | Customer/user owner |
| title | string(3..120) | yes | Trimmed |
| description | string(10..5000) | yes | Trimmed |
| category | enum | yes | Existing task categories |
| budgetMinor | integer > 0 | yes | Minor units |
| currency | enum (`RUB`) | yes | Existing currency constraint |
| deadlineAt | UTC datetime | yes | Must be future on create/publish |
| status | enum | yes | `DRAFT, OPEN, IN_PROGRESS, REVIEW, COMPLETED, CANCELLED`; legacy `IN_DEAL, CLOSED` read-compatible during migration |
| publishedAt | UTC datetime nullable | no | Set on publish |
| reviewSubmittedAt | UTC datetime nullable | no | Set when performer submits for review |
| completedAt | UTC datetime nullable | no | Set on completion |
| cancelledAt | UTC datetime nullable | no | Set on cancellation |
| selectedProposalId | UUID nullable | no | Accepted TaskResponse/Proposal |
| selectedPerformerId | UUID nullable | no | Performer assigned at selection |
| escrowDealId | UUID nullable | no | Linked PaymentDeal |
| createdAt | UTC datetime | yes | |
| updatedAt | UTC datetime | yes | |

**Validation rules**:
- Create: required fields present; budget positive integer; deadline future; initial `DRAFT`.
- Publish: owner only; `DRAFT -> OPEN`; deadline still future.
- Edit: owner only; editable only before work starts/funds held as defined by transitions.
- Cancel: owner only; disallowed after escrow release/completion; cancellation before hold allowed.

**State transitions**:

| From | To | Actor | Guard |
|---|---|---|---|
| DRAFT | OPEN | owner | valid task fields |
| DRAFT | CANCELLED | owner | no released escrow |
| OPEN | IN_PROGRESS | owner via selection use case | selected proposal pending, performer beneficiary ready, escrow hold succeeds atomically |
| OPEN | CANCELLED | owner | no held/released escrow |
| IN_PROGRESS | REVIEW | selected performer | assigned performer only |
| REVIEW | COMPLETED | owner | escrow release/split/payout succeeds atomically |
| IN_PROGRESS | CANCELLED | owner/system policy | only if business policy allows before release; default out of scope after hold except explicit failure handling |

Invalid transitions return conflict/invalid-state error.

### Proposal (TaskResponse)

Existing `TaskResponse` is the proposal record.

| Field | Type | Required | Notes |
|---|---|---:|---|
| id | UUID | yes | |
| taskId | UUID | yes | FK Task |
| performerId | UUID | yes | FK User |
| message | string(1..2000) | yes | Cover message |
| proposedPriceMinor | integer > 0 | yes | Minor units |
| proposedCompletionAt | UTC datetime | yes | Proposed term/deadline; future on submit |
| status | enum | yes | `SUBMITTED, UPDATED, WITHDRAWN, ACCEPTED, REJECTED` |
| submittedAt | UTC datetime | yes | |
| updatedAt | UTC datetime | yes | |
| decidedAt | UTC datetime nullable | no | Set on accept/reject/withdraw decision |

**Validation rules**:
- Performer must be authenticated and have completed/verified beneficiary profile.
- Task must be `OPEN`.
- Performer cannot propose on own task.
- One active proposal per performer/task (`SUBMITTED` or `UPDATED` count as active).

**State transitions**:

| From | To | Actor | Guard |
|---|---|---|---|
| SUBMITTED | UPDATED | performer | task still OPEN; active proposal |
| UPDATED | UPDATED | performer | task still OPEN |
| SUBMITTED/UPDATED | WITHDRAWN | performer | before acceptance |
| SUBMITTED/UPDATED | ACCEPTED | owner selection use case | selected proposal; atomic with task/deal |
| SUBMITTED/UPDATED | REJECTED | owner selection use case | non-selected pending proposals during atomic selection |

### Escrow Deal (PaymentDeal extension)

| Field | Type | Required | Notes |
|---|---|---:|---|
| id | UUID | yes | |
| taskId | UUID | yes | New linkage |
| proposalId | UUID | yes | Selected TaskResponse |
| customerId | UUID | yes | Task owner |
| performerId | UUID | yes | Selected performer |
| beneficiaryId | UUID | yes | Verified beneficiary used for payout |
| nominalAccountId | string | yes | Existing nominal account identifier |
| amountMinor | integer > 0 | yes | Held amount; agreed proposal/task amount |
| currency | string(3) | yes | Same as task |
| platformFeeMinor | integer >= 0 | yes | Commission amount |
| netPayoutMinor | integer >= 0 | yes | amount - platformFeeMinor |
| status | enum | yes | Existing `CREATED, HELD, SPLIT, PAID, FAILED, CANCELLED` |
| heldAt | UTC datetime nullable | no | Set on hold |
| releasedAt | UTC datetime nullable | no | Set on payout/release |
| failureReason | string nullable | no | Internal-safe reason code/detail |
| createdAt | UTC datetime | yes | |
| updatedAt | UTC datetime | yes | |

**Validation rules**:
- amount/currency match selected proposal/task agreement.
- platformFeeMinor < amountMinor; netPayoutMinor = amountMinor - platformFeeMinor.
- Beneficiary belongs to performer and is verified at hold/release.
- No raw gateway payload/secret persisted in client-visible fields.

**State transitions**:

| From | To | Trigger | Guard |
|---|---|---|---|
| CREATED | HELD | selection use case | gateway hold success; UoW commit |
| HELD | SPLIT | completion use case | gateway split/release step success |
| SPLIT | PAID | completion use case | gateway payout success |
| CREATED/HELD/SPLIT | FAILED | gateway/use-case failure | failure recorded; business rollback rules prevent partial exposed state |

### Beneficiary Profile (existing)

| Field | Type | Required | Notes |
|---|---|---:|---|
| id | UUID | yes | |
| userId | UUID | yes | Performer owner |
| subjectType | enum | yes | individual/self-employed/sole proprietor/legal entity |
| requisites | object | yes | Provider-specific required fields |
| verificationStatus | enum | yes | `PENDING, VERIFIED, REJECTED` |
| providerExternalId | string nullable | no | Internal; never exposed raw |

**Readiness rule**: performer can submit proposal only when they have a completed beneficiary profile with `VERIFIED` status suitable for payout.

### Status History Entities

#### TaskStatusEvent (existing)

| Field | Type | Required | Notes |
|---|---|---:|---|
| id | UUID | yes | |
| taskId | UUID | yes | |
| actorId | UUID nullable | yes/no by case | System actions may use system actor marker if supported |
| fromStatus | enum nullable | yes | null for initial |
| toStatus | enum | yes | |
| reason | string nullable | no | |
| occurredAt | UTC datetime | yes | |

#### ProposalStatusEvent / TaskResponseStatusEvent

Add immutable history if not already persisted. Same shape as TaskStatusEvent with `proposalId/taskResponseId`.

#### PaymentDealStatusEvent / Deal History

Add immutable deal status history or equivalent audit records: dealId, actorId, fromStatus, toStatus, reason, occurredAt, correlationId.

### Lifecycle Event (Domain Event)

| Field | Type | Required | Notes |
|---|---|---:|---|
| eventType | string | yes | Stable name |
| aggregateType | string | yes | task/proposal/deal |
| aggregateId | UUID | yes | |
| payload | object | yes | IDs/statuses/correlation; no secrets |
| occurredAt | UTC datetime | yes | |
| correlationId | string | yes | Request/operation correlation |

**Dispatch rule**: emitted/handled after successful UoW commit.

## Relationships

- User 1..* Task (owner)
- Task 1..* Proposal/TaskResponse
- Task 0..1 EscrowDeal (active/selected deal)
- Proposal 0..1 EscrowDeal
- User 1..* BeneficiaryProfile
- EscrowDeal 1..1 BeneficiaryProfile (selected payout beneficiary)
- Task 1..* TaskStatusEvent
- Proposal 1..* ProposalStatusEvent
- EscrowDeal 1..* DealStatusEvent

## Read Models / API Projections

- **TaskListItem**: task fields + status + owner summary + proposal count/selected flags as permitted.
- **TaskDetail**: task fields + viewer-permitted proposal summary + escrow summary (held/released/failed status label, no provider secrets).
- **ProposalView**: proposal fields + performer display reference + status.
- **EscrowSummary**: deal status, amount, currency, commission/payout summary, timestamps; no raw gateway payload.

## Migration Notes

- Additive migrations preferred: extend task status enum/checks, add task escrow linkage columns, extend payment_deals linkage/audit columns, add proposal/deal status event tables if missing.
- Backfill legacy `OPEN/IN_DEAL/CLOSED` carefully; do not invalidate existing 002 data.
- Update shared Zod schemas/constants and generated DTOs in same change.
