# ADR 0003: Selective Allowlisted Caching

- Status: Accepted
- Date: 2026-11-28
- Related: [Quickstart scenario 9](../../specs/001-monorepo-auth-foundation/quickstart.md#9-selective-cache-behavior), [transactions and cache contract](../../specs/001-monorepo-auth-foundation/contracts/transactions-cache-forms.md)

## Context

Read-heavy user projections and reference dictionaries benefit from caching, but
payment state is money-bearing and status-sensitive. Stale deal, split,
operation, or session data is unacceptable. A broad cache would also duplicate
session-store responsibilities and make invalidation hard to reason about.

## Decision

- `Core/Domain/Shared/Services/CacheKeyRegistry.ts` is the only producer of
  backend cache keys. Keys must match `cache:<allowed-target>:<identifier>` where
  the target is `user-profile`, `user-locale`, or `reference:*`.
- Identifiers use a restricted character pattern and are rejected when they
  contain forbidden fragments such as `deal`, `split`, `operation`, `money`,
  `status`, `payment`, `session`, `requisite`, `password`, or `token`.
- `Infrastructure/Cache/CacheAsideService.ts` reads through `CachePort` with a
  positive configurable TTL (default 60 seconds) and writes only allowlisted
  keys. TTL is a safety net, not the primary correctness mechanism.
- Committed domain events drive invalidation. Registry mapping currently covers
  `user.profile.updated` and `user.locale.changed`, invalidating the affected
  user profile and locale keys.
- Payment deals, deal splits, payment operations, money values, deal statuses,
  and session records are never cached as `cache:*` entries. Sessions use the
  dedicated session store.

## Consequences

- Cache usage is explicit and auditable; new cacheable data requires a registry
  change rather than an ad hoc key string.
- Mutation paths remain authoritative because invalidation follows committed
  events; failed unit-of-work operations invalidate nothing.
- Reference dictionaries can be cached with bounded staleness, while payment
  reads always go to the source of truth.
- Adding a new cacheable target requires updating the key pattern and tests.

## Verification

Cache-key and transaction tests are part of the green automated suites recorded in
[validation-report.md](../validation-report.md). Live Redis key inspection is not
claimed.
