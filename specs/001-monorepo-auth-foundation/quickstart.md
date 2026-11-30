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

1. From a clean checkout, copy the environment template: `cp .env.example .env`.
   Keep the placeholder secrets; the backend environment self-check rejects
   committed real values.
2. Install workspaces: `pnpm install`.
3. Start PostgreSQL and Redis: `docker compose up -d --wait` (or
   `docker compose up -d` on older Compose versions, then `docker compose ps`).
   Start the local S3-compatible service with
   `docker compose --profile storage up -d --build minio minio-init`.
4. Confirm buckets: `docker compose --profile storage logs minio-init`. The
   service uses `mc mb --ignore-existing` for both `S3_PUBLIC_BUCKET` and
   `S3_PRIVATE_BUCKET`, so restarts are idempotent. A manual re-run is
    available after `pnpm --filter backend build` with
    `node apps/backend/dist/apps/backend/src/Infrastructure/Storage/EnsureBuckets.js`.
5. Apply database migrations: `pnpm --filter backend migration:run`.
6. Start all apps: `pnpm dev`. Backend listens on `http://localhost:3001`, web
   on `http://localhost:3002`.

Expected: all containers report healthy, public and private buckets exist,
backend answers `GET /health`, web and Expo clients start. The environment key
self-check is covered by `pnpm --filter backend test` and can be run directly
after a build with
`node apps/backend/dist/apps/backend/src/Infrastructure/Configuration/EnvironmentSelfCheck.js`.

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
are healthy and both buckets were created automatically. Check that
`cp .env.example .env` followed by `pnpm --filter backend test` passes the
configuration contract, and that a second startup or bucket-script run reports
no newly created buckets. See spec story 1.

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

### 8. Unit of work and post-commit effects

Run the backend integration suite with an injected failure between beneficiary
and deal writes. Confirm no partial rows remain, no domain event is dispatched
and no cache key is invalidated. Repeat with success and confirm exactly one
post-commit dispatch and the expected invalidation. See
[transactions-cache-forms.md](./contracts/transactions-cache-forms.md).

### 9. Selective cache behavior

Read an allowed reference dictionary twice and confirm the second read is a
Redis cache hit. Mutate its source and confirm the committed event removes the
registry key. Create, hold and split a deal; verify no Redis `cache:*` entry is
written for deal status, splits, operations or money values.

### 10. Client query and form validation

In both clients, submit invalid registration/deal forms and confirm Zod errors
from shared schemas appear before any request. Submit valid forms, confirm the
mutation succeeds and the affected `QueryKeyFactory` families are invalidated
and refetched. Trigger a server-side localized error and confirm the displayed
text comes from the API `message` field only.

## Exit Criteria

All automated gates pass and every scenario above completes with the expected
outcome. Any failed gate blocks `/speckit.tasks` and implementation sign-off.
