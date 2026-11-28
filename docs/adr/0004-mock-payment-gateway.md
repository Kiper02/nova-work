# ADR 0004: Mock Payment Gateway for Local Development

- Status: Accepted
- Date: 2026-11-28
- Related: [Quickstart scenario 6](../../specs/001-monorepo-auth-foundation/quickstart.md#6-payments-lifecycle), [Payments API contract](../../specs/001-monorepo-auth-foundation/contracts/payments-api.md)

## Context

The payment lifecycle must be testable without external bank credentials or
network access. Domain use cases need beneficiary registration, verification,
hold, split, payout, and status operations through
`Core/Ports/PaymentGatewayPort.ts`, and every operation needs a correlation ID
and redacted observability output.

## Decision

- `Infrastructure/Gateways/MockPaymentGatewayAdapter.ts` implements
  `IPaymentGatewayPort` for local and test environments. It performs no HTTP,
  socket, or SDK calls to an external provider.
- Each operation emits a structured `LogEvent` with `eventType`
  `payment.gateway.operation`, operation type, correlation ID, and redacted
  details (IDs, amounts, outcome, deterministic reference, status transition).
  Existing log redaction and subscriber rules apply.
- Results are deterministic: provider references are hashes of domain IDs, and a
  stable JSON payload hash (sorted object keys) records idempotency keys and
  payment details.
- Replaying an identical keyed operation returns the stored result with
  `outcome: REPLAY`. Reusing a key with a different payload raises
  `PAYMENTS.IDEMPOTENCY_CONFLICT`.
- Status transitions are simulated as `CREATED -> HELD -> SPLIT -> PAID`. The
  adapter is replaceable by another port implementation without changing
  `Core`.

## Consequences

- Full lifecycle, replay, conflict, and no-network behavior can be exercised
  locally and in automated tests.
- Structured events make mock operations traceable alongside real logs without
  exposing requisites, tokens, or secrets.
- Results are process-local; a restart clears recorded operations. The adapter
  is not a production payment provider and must not be treated as durable
  settlement.
- A real gateway adapter must preserve the port contract, idempotency semantics,
  correlation propagation, and redaction policy.

## Verification

Payment contract, unit, and integration suites are green as recorded in
[validation-report.md](../validation-report.md). External provider integration
was not performed and is not claimed.
