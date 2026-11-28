# Contract: Payments API And Ports

Base path: `/api/v1/payments`. All DTOs and Zod schemas come from
`packages/shared`. Errors follow [api-error.md](./api-error.md).

## HTTP Endpoints

### POST `/payments/beneficiaries`

- Request: `{ subjectType, requisites, providerExternalId? }`.
- Success: `201` with public beneficiary fields and verification status.
- Failure: `PAYMENTS.INVALID_REQUISITES` or
  `PAYMENTS.DUPLICATE_EXTERNAL_ID`.

### GET `/payments/beneficiaries`

- Requires session; returns beneficiaries owned by the current user.

### POST `/payments/deals`

- Request: `{ beneficiaryId, amountMinor, currency, platformFeeMinor }`.
- Success: `201` with a deal in `CREATED` state.
- Failure: invalid money values use `PAYMENTS.INVALID_DEAL_STATE`.

### POST `/payments/deals/:id/hold`

- Requires `Idempotency-Key` header.
- Success: `200` with deal in `HELD` state.
- Replay with same key/payload returns the stored result; conflicting payload
  returns `PAYMENTS.IDEMPOTENCY_CONFLICT`.

### POST `/payments/deals/:id/split`

- Requires `Idempotency-Key` header and verified beneficiaries.
- Success: `200` with deal in `SPLIT` state and split records.

### POST `/payments/deals/:id/payout`

- Requires `Idempotency-Key` header.
- Success: `200` with deal in `PAID` state.

### GET `/payments/deals/:id`

- Returns deal status, amount, fee, net payout and split summaries.
- Provider details are never exposed.

## Application Ports

### `IPaymentGatewayPort`

Operations (names only; signatures are defined in `packages/shared` contracts
and implemented in the backend Application layer):

- `registerBeneficiary(beneficiary): Promise<ProviderBeneficiaryRef>`
- `getVerificationStatus(reference): Promise<VerificationStatus>`
- `hold(deal, idempotencyKey): Promise<GatewayOperationResult>`
- `split(deal, splits, idempotencyKey): Promise<GatewayOperationResult>`
- `payout(deal, idempotencyKey): Promise<GatewayOperationResult>`
- `getDealStatus(dealId): Promise<DealStatus>`

### `IBeneficiaryRegistryPort`

- `save(beneficiary): Promise<Beneficiary>`
- `findById(id): Promise<Beneficiary | null>`
- `findByProviderExternalId(externalId): Promise<Beneficiary | null>`
- `listByUser(userId): Promise<Beneficiary[]>`

Use cases depend only on these ports and domain entities. Bank or provider
imports are forbidden in Application and Domain.

## Mock Adapter Behavior

- `MockPaymentGatewayAdapter` implements `IPaymentGatewayPort` in
  Infrastructure.
- Deterministic transitions: `CREATED -> HELD -> SPLIT -> PAID`.
- No network calls and no provider credentials.
- Emits one structured event per operation with operation type, deal/beneficiary
  references, transition, amount, correlation ID, duration and outcome.
- Respects idempotency keys and returns stored results on replay.
- Logs never contain secrets, session IDs or raw bank requisites.
