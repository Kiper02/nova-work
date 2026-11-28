# Contract: Transactions, Cache Invalidation, Query Keys And Forms

## Backend `IUnitOfWork`

- Every state-changing use case receives `IUnitOfWork` from Application ports.
- The adapter owns one TypeORM `QueryRunner`, opens a transaction and exposes
  repositories bound to that runner.
- Success calls `commit()`; any `AppError` or unexpected failure calls
  `rollback()` and rethrows.
- Domain events and cache invalidations are buffered in the unit and dispatched
  by `PostCommitDispatcher` only after commit. Rollback dispatches nothing.

## Cache Key Registry

- `CacheKeyRegistry` is the only producer of backend cache keys.
- Allowed targets: read-heavy user projections and reference dictionaries.
- Forbidden targets: payment deals, deal splits, payment operations, money
  values and deal statuses; sessions use the dedicated session store.
- Module subscribers observe committed domain events and invalidate registry
  keys. TTL is a safety net, not the primary invalidation mechanism.

## Client `QueryKeyFactory`

- `apps/web/src/shared/query/query-key.factory.ts` and
  `apps/mobile/src/shared/query/query-key.factory.ts` expose typed key builders
  for users, sessions, beneficiaries and deals.
- `entities/*/api` defines query options and mutations using those keys;
  `features/*` composes them behind facades/hooks.
- Every mutation MUST invalidate all affected key families after success; raw
  network responses MUST NOT be written directly into query state.

## Shared Form Schemas

- `packages/shared/src/schemas/` owns all Zod schemas and inferred input types.
- `features/*` uses `useForm` with `zodResolver(sharedSchema)` from
  `@hookform/resolvers/zod`; local duplicate schemas are forbidden.
- Validation and server errors are displayed from localized API `message`
  fields through shadcn/ui toasts on web and alerts on mobile.
