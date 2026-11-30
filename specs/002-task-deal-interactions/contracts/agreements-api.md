# Contract: Agreements API

**Spec**: [spec.md](../spec.md) | **Data model**: [data-model.md](../data-model.md)  
**Related**: [task-responses-api.md](./task-responses-api.md)

## Common Rules

- Base path: `/api/v1`; authenticated session required on every route.
- "Deal" in the UI means this `Agreement`; it is not a payment deal. No route
  holds, splits, pays out or creates beneficiaries.
- Request bodies are validated with shared Zod schemas from
  `packages/shared/src/schemas/agreement.ts`.
- Response bodies use `AgreementDto` and `StatusEventDto` from
  `packages/shared/src/dto/agreement.ts`.
- Collections use the same `page`/`limit` rules and `{ data, meta }` envelope as
  [tasks-api.md](./tasks-api.md).
- `paymentDealId` is read-only and `null` in this release.

## `GET /agreements/mine`

Lists agreements where the signed-in user is customer or performer.

| Query | Type | Default | Rule |
|-------|------|---------|------|
| `status` | `AgreementStatus` | none | Exact status filter |
| `page` | integer | `1` | At least 1 |
| `limit` | integer | `20` | Clients send 20 |

**Success**: `200` with `{ data: AgreementDto[], meta }`; each item includes
counterparty display name, amount, completion target, status and next action.

**Errors**: `400 SYSTEM.VALIDATION_FAILED`, `401 AUTH.SESSION_EXPIRED`.

## `GET /agreements/:agreementId`

Returns full agreement details for one of the two parties.

**Success**: `200` with `AgreementDto`, including:

- `reference`, `taskId`, `responseId`, `customerId`, `performerId`.
- Original response terms (`responsePriceMinor`, `responseCompletionAt`,
  `responseMessage`) and final terms (`scope`, `amountMinor`, `currency`,
  `completionTargetAt`).
- `status`, confirmation/completion/cancellation timestamps, reason and
  `statusEvents` in chronological order.

**Errors**: `403 AGREEMENTS.FORBIDDEN`, `404 AGREEMENTS.NOT_FOUND`.

## `POST /agreements/:agreementId/confirm`

Records the caller's confirmation of final terms. The role is inferred from the
session; callers cannot confirm for the other party. No request body.

**Success**: `200` with `AgreementDto`. Status becomes `ACTIVE` when both
`customerConfirmedAt` and `performerConfirmedAt` are present; otherwise it stays
`PENDING_CONFIRMATION`.

**Errors**: `403 AGREEMENTS.FORBIDDEN`, `409 AGREEMENTS.INVALID_STATUS`,
`404 AGREEMENTS.NOT_FOUND`.

## `POST /agreements/:agreementId/reject`

Rejects pending terms. The caller must be a party.

| Input | Type | Required | Rule |
|-------|------|----------|------|
| `reason` | string | Yes | Trimmed, 1-500 chars |

**Success**: `200` with `AgreementDto` (`status: CANCELLED`, reason recorded).

**Errors**: `400 AGREEMENTS.INVALID_FIELD`, `403 AGREEMENTS.FORBIDDEN`,
`409 AGREEMENTS.INVALID_STATUS`, `404 AGREEMENTS.NOT_FOUND`.

## `POST /agreements/:agreementId/cancel`

Cancels a `PENDING_CONFIRMATION` or `ACTIVE` agreement. Either party may call.

| Input | Type | Required | Rule |
|-------|------|----------|------|
| `reason` | string | Yes | Trimmed, 1-500 chars |

**Success**: `200` with `AgreementDto` (`status: CANCELLED`).

**Errors**: `400 AGREEMENTS.INVALID_FIELD`, `403 AGREEMENTS.FORBIDDEN`,
`409 AGREEMENTS.INVALID_STATUS`, `404 AGREEMENTS.NOT_FOUND`.

## `POST /agreements/:agreementId/completion`

Performer-only submission of completed work. No request body.

**Success**: `200` with `AgreementDto`; status remains `ACTIVE` and
`completionSubmittedAt` is set.

**Errors**: `403 AGREEMENTS.FORBIDDEN`, `409 AGREEMENTS.INVALID_STATUS`,
`404 AGREEMENTS.NOT_FOUND`.

## `POST /agreements/:agreementId/completion/accept`

Customer-only acceptance after performer submission. No request body.

**Success**: `200` with `AgreementDto` (`status: COMPLETED`, `completedAt` set).

**Errors**: `403 AGREEMENTS.FORBIDDEN`, `409 AGREEMENTS.INVALID_STATUS` when not
`ACTIVE` or no completion was submitted, `404 AGREEMENTS.NOT_FOUND`.

## Status Transition Summary

| From | To | Route(s) |
|------|----|----------|
| `PENDING_CONFIRMATION` | `ACTIVE` | Two `confirm` calls, one per party |
| `PENDING_CONFIRMATION` | `CANCELLED` | `reject` or `cancel` |
| `ACTIVE` | `COMPLETED` | `completion` then `completion/accept` |
| `ACTIVE` | `CANCELLED` | `cancel` |
| `COMPLETED`, `CANCELLED` | none | Terminal; all actions return `409` |
