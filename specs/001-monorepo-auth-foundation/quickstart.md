# Quickstart: Monorepo Auth Foundation

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)
**Data model**: [data-model.md](./data-model.md) | **Contracts**: [contracts/](./contracts/)

This is a validation guide for the implemented feature. Package scripts below
are the planned aliases to be declared in `turbo.json`; exact names may be
normalized during setup, but the checks and outcomes remain mandatory.

## Prerequisites

- Node.js LTS and pnpm installed.
- Docker with Compose plugin available.
- Ports for PostgreSQL, Redis, MinIO API/console, backend, web and Expo are free.

## Setup

1. Copy the environment template: `cp .env.example .env`.
2. Install workspaces: `pnpm install`.
3. Start infrastructure: `docker compose up -d`.
4. Apply database migrations: `pnpm --filter backend migration:run`.
5. Start all apps: `pnpm dev`.

Expected: all containers report healthy, public and private buckets exist,
backend answers its health check, web and Expo clients start.

## Automated Gates

Run from the repository root:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm format:check`
- `pnpm test`
- `pnpm --filter backend test:integration`
- `pnpm --filter backend test:e2e`

Expected: zero TypeScript errors, zero lint errors, all unit/contract tests
pass, integration tests use disposable containers, and HTTP contract tests
match [auth-api.md](./contracts/auth-api.md) and
[payments-api.md](./contracts/payments-api.md).

## Validation Scenarios

### 1. Local environment

Run `docker compose ps` and inspect MinIO. Verify PostgreSQL, Redis and MinIO
are healthy and both buckets were created automatically. See spec story 1.

### 2. Registration and email sign-in (web)

Open the web app, register with a unique email, sign out, sign in again and
request the current profile. Verify the session cookie is HttpOnly and not
readable from page scripts, and that a mutation without a CSRF token is
rejected. See [auth-api.md](./contracts/auth-api.md).

### 3. Session management

Create sessions from web and mobile, list them from one client, revoke the
other session and confirm the next protected request with the revoked
identifier fails immediately. Verify raw session IDs are absent from the list.

### 4. Mobile sign-in

Start Expo, sign in with the same account and confirm the profile screen loads
using the returned session identifier in the dedicated header. No cookie or
JavaScript-readable storage is used.

### 5. Localized errors

Set profile locale to Russian and send `Accept-Language: en`; trigger invalid
credentials and confirm a Russian message in the web toast. Repeat without a
profile locale to get English, then remove the header to get the English
default. Verify the mobile alert uses the same server `message`. See
[api-error.md](./contracts/api-error.md).

### 6. Payments lifecycle

Register beneficiaries of all four subject types, create a deal with an amount
and platform fee, hold it, split it and pay it out using
`MockPaymentGatewayAdapter`. Replay a hold with the same idempotency key and
confirm the stored result; reuse the key with a different payload and confirm
`PAYMENTS.IDEMPOTENCY_CONFLICT`. Verify no external bank call occurs.

### 7. Observability and storage

Trigger an unexpected error and confirm a masked localized client response,
full sanitized log records and an error-tracker event. Upload a public and a
private file through the storage facility; retrieve both, then confirm the
private file is denied without authorization.

## Exit Criteria

All automated gates pass and every scenario above completes with the expected
outcome. Any failed gate blocks `/speckit.tasks` and implementation sign-off.
