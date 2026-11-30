# Escrow Deal API Contract

Escrow operations are exposed through payment/deal resources. Internal gateway/provider details are never returned.

## POST /api/v1/payments/deals

Creates an escrow deal for a selected task proposal. Normally called by the task selection use case; direct external use is restricted to authorized system flows if exposed.

**Auth**: required session; task owner/customer.  
**Body**: `CreateEscrowDealRequestDto`
- `taskId`
- `proposalId` / `taskResponseId`
- `beneficiaryId`
- `amountMinor`
- `currency`
- `platformFeeMinor`
- `idempotencyKey` (if client-initiated)

**Success**: `201` `PaymentDealDto` with `status=CREATED` and escrow linkage fields.

**Errors**: `400`, `401`, `403`, `404`, `409 PAYMENTS.INVALID_DEAL_STATE|PAYMENTS.INVALID_AMOUNT`.

## POST /api/v1/payments/deals/:dealId/hold

Places funds on hold in nominal account.

**Auth**: required session; authorized customer/system actor.  
**Headers**: `Idempotency-Key` required for mutating payment operation.  
**Success**: `200` `PaymentDealDto` with `status=HELD`.

**Errors**: `400`, `401`, `403`, `404`, `409 PAYMENTS.IDEMPOTENCY_CONFLICT|PAYMENTS.INVALID_DEAL_STATE`, `503 PAYMENTS.GATEWAY_UNAVAILABLE`.

## POST /api/v1/payments/deals/:dealId/release

Releases held escrow, splits platform commission and beneficiary payout.

**Auth**: required session; task owner confirmation flow / authorized actor.  
**Headers**: `Idempotency-Key` required.  
**Body**: `ReleaseEscrowDealRequestDto` (`taskId` or derived context, optional reason/correlation).  
**Success**: `200` `ReleaseEscrowDealResultDto` containing deal `PAID`, split records/summary, and task completion-ready status.

**Atomicity**: release, split record, deal completion, and task completion are committed as one business operation; gateway failure returns error and no partial completion.

**Errors**: `401`, `403`, `404`, `409 PAYMENTS.INVALID_DEAL_STATE|PAYMENTS.BENEFICIARY_NOT_VERIFIED|PAYMENTS.IDEMPOTENCY_CONFLICT`, `503 PAYMENTS.GATEWAY_UNAVAILABLE`.

## GET /api/v1/payments/deals/:dealId

Returns deal summary for authorized participants.

**Auth**: required session; customer, performer, or authorized admin/support role as applicable.  
**Success**: `200` `PaymentDealDto`/`EscrowDealSummaryDto`.

**Errors**: `401`, `403`, `404`.

## GET /api/v1/tasks/:taskId/escrow

Convenience read model for task detail pages.

**Auth**: required session; task participants.  
**Success**: `200` escrow summary or `204`/empty object when no deal exists, per implementation choice; response must be documented.

**Errors**: `401`, `403`, `404`.
