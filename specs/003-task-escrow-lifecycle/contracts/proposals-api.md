# Proposals API Contract

Task proposals reuse the existing TaskResponse resource/DTO family where possible.

## POST /api/v1/tasks/:taskId/responses

Submits a proposal for a published task.

**Auth**: required session.  
**Eligibility**: performer must have completed/verified beneficiary profile; cannot propose on own task; task must be `OPEN`; no active proposal for same performer/task.  
**Body**: `SubmitTaskResponseRequestDto` (`message`, `proposedPriceMinor`, `proposedCompletionAt`).

**Success**: `201` `TaskResponseDto` with `status=SUBMITTED`.

**Errors**:
- `400 SYSTEM.VALIDATION_FAILED|RESPONSES.INVALID_FIELD`
- `401 AUTH.SESSION_EXPIRED`
- `403 RESPONSES.FORBIDDEN|PAYMENTS.BENEFICIARY_NOT_VERIFIED`
- `404 TASKS.NOT_FOUND`
- `409 RESPONSES.DUPLICATE_ACTIVE|RESPONSES.INVALID_STATE|TASKS.INVALID_STATE`

## PATCH /api/v1/responses/:responseId

Updates an active proposal before selection.

**Auth**: required session; performer owner only.  
**Body**: `UpdateTaskResponseRequestDto`.  
**Success**: `200` `TaskResponseDto` with `status=UPDATED` when changed.

**Errors**: `400`, `401`, `403`, `404 RESPONSES.NOT_FOUND`, `409 RESPONSES.INVALID_STATE`.

## POST /api/v1/responses/:responseId/withdraw

Withdraws an active proposal before acceptance.

**Auth**: required session; performer owner only.  
**Success**: `200` `TaskResponseDto` with `status=WITHDRAWN`.

**Errors**: `401`, `403`, `404`, `409 RESPONSES.INVALID_STATE`.

## GET /api/v1/tasks/:taskId/responses

Lists proposals for a task.

**Auth**: required session; task owner sees all; performer sees own proposal as allowed by policy.  
**Query**: `ListTaskResponsesQueryDto` (`page`, `limit`, `status?`).  
**Success**: `200` `{ data: TaskResponseDto[], meta: PaginationMetaDto }`.

**Errors**: `400`, `401`, `403`, `404 TASKS.NOT_FOUND`.

## GET /api/v1/responses/mine

Lists proposals submitted by current performer.

**Auth**: required session.  
**Query**: `ListMyResponsesQueryDto` (`page`, `limit`, `status?`).  
**Success**: `200` paginated `TaskResponseDto` list.

## POST /api/v1/tasks/:taskId/responses/:responseId/select

Selects a performer/proposal and starts escrow.

**Auth**: required session; task owner only.  
**Body**: `SelectTaskProposalRequestDto` (optional idempotency key / acceptance note if required).  
**Success**: `200` `TaskSelectionResultDto` containing:
- `task`: status `IN_PROGRESS`, selected performer/proposal references
- `selectedResponse`: `ACCEPTED`
- `rejectedResponseIds`: other pending proposals
- `deal`: escrow deal summary with `HELD`

**Atomicity**: task transition, proposal acceptance/rejections, deal creation, and hold succeed or fail together. No partial state exposed.

**Errors**:
- `400 SYSTEM.VALIDATION_FAILED`
- `401 AUTH.SESSION_EXPIRED`
- `403 TASKS.FORBIDDEN|PAYMENTS.BENEFICIARY_NOT_VERIFIED`
- `404 TASKS.NOT_FOUND|RESPONSES.NOT_FOUND`
- `409 TASKS.INVALID_STATE|RESPONSES.INVALID_STATE|AGREEMENTS.ALREADY_EXISTS|PAYMENTS.INVALID_DEAL_STATE`
- `503 PAYMENTS.GATEWAY_UNAVAILABLE`
