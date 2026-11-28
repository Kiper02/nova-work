# Data Model: Monorepo Auth Foundation

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)
**Database**: PostgreSQL via TypeORM; Redis for sessions and selective
Cache-Aside entries; S3-compatible object storage for files and log archives.

## Persistence Boundary

Domain models are plain TypeScript entities with no TypeORM imports. Each
persisted entity has a separate TypeORM schema, mapper, repository, migration
and subscriber file inside its owning backend module. Mappers are the only
conversion point between domain and persistence representations.

## Entities

### User (`users` module)

- `id`: UUID, generated on creation.
- `email`: unique, normalized lowercase address.
- `passwordHash`: one-way derived value from a dedicated password-hashing
  function; never returned by any API.
- `locale`: `RU` or `EN`, default `EN`; authoritative locale for error
  localization.
- `createdAt`, `updatedAt`: UTC timestamps.

**Validation**: email must pass the shared Zod email schema; password must
satisfy the configured policy before hashing; duplicate email raises
`AUTH.EMAIL_ALREADY_EXISTS` without revealing account existence to anonymous
callers.

**Relationships**: owns sessions, external identities, beneficiaries, deals and
stored files.

**Files**: `domain/user.entity.ts`,
`infrastructure/typeorm/user.schema.ts`, `user.mapper.ts`,
`user.repository.ts`, `infrastructure/migrations/`,
`infrastructure/subscribers/`.

### Session (Redis, `auth` module)

- `sessionId`: opaque high-entropy identifier; never logged in raw form.
- `userId`: owning user UUID.
- `expiresAt`, `createdAt`, `lastActivityAt`: UTC timestamps.
- `ip`, `userAgent`, `clientType` (`WEB` | `MOBILE`): device context.
- `locale`: point-in-time snapshot used before profile data is available.

**Validation**: missing, expired or tampered identifiers are rejected; TTL is
mandatory; revocation removes the record so the next request fails. Session
lists omit `sessionId`.

**State transitions**: `ACTIVE -> REVOKED` on sign-out or user revoke;
`ACTIVE -> EXPIRED` when TTL elapses.

### Cache Entry (Redis, `core` module)

- `key`: centralized key from `cache-key.registry.ts`; includes entity type,
  identifier and optional scope.
- `value`: serialized read model from an allowlisted read-heavy entity or
  reference dictionary.
- `ttl`: mandatory expiry; cache misses fall back to the repository.

**Validation**: `PaymentDeal`, `DealSplit`, `PaymentOperation`, money values,
deal statuses and session records MUST NOT be stored in this cache. Cache keys
are only produced by the registry; ad-hoc keys are rejected in review.

**Invalidation**: committed domain events are observed by module subscribers
that call the registry to delete affected keys. Rollbacks emit no invalidation.

### Buffered Domain Event (`core` module)

- `eventType`: stable name such as `user.locale.changed` or `beneficiary.verified`.
- `aggregateId`: UUID of the changed aggregate.
- `occurredAt`: UTC timestamp; `correlationId` links logs and cache actions.
- `payload`: redacted typed data required by subscribers.

**Validation**: events are created in domain/application code, buffered by
`IUnitOfWork`, and dispatched only after successful commit; no event survives
a rollback.

### External Identity (`auth` module)

- `id`: UUID.
- `userId`: linked user UUID.
- `provider`: supported OAuth2 provider identifier.
- `providerAccountId`: provider-scoped account identifier.
- `linkedAt`: UTC timestamp.

**Validation**: `(provider, providerAccountId)` is unique; callback must carry
verified identity data and valid state.

### Beneficiary (`payments` module)

- `id`: UUID.
- `userId`: owning user UUID.
- `subjectType`: `INDIVIDUAL` | `SELF_EMPLOYED` | `SOLE_PROPRIETOR` |
  `LEGAL_ENTITY`.
- `verificationStatus`: `PENDING` | `VERIFIED` | `REJECTED`.
- `requisites`: structured payout details validated per subject type.
- `providerExternalId`: provider identifier, nullable until registered.
- `createdAt`, `updatedAt`: UTC timestamps.

**Validation**: requisites vary by subject type and are validated by shared
Zod schemas; duplicate provider external ID raises
`PAYMENTS.DUPLICATE_EXTERNAL_ID`.

**State transitions**: `PENDING -> VERIFIED | REJECTED`; `REJECTED -> PENDING`
on resubmission.

**Files**: `domain/beneficiary.entity.ts`,
`infrastructure/typeorm/beneficiary.schema.ts`, `beneficiary.mapper.ts`,
`beneficiary.repository.ts`, dedicated migration and subscriber files.

### PaymentDeal (`payments` module)

- `id`: UUID.
- `userId`: owner UUID.
- `nominalAccountId`: nominal settlement account identifier.
- `amountMinor`: positive integer in currency minor units.
- `currency`: ISO 4217 code.
- `platformFeeMinor`: non-negative integer, strictly less than amount.
- `netPayoutMinor`: derived as `amountMinor - platformFeeMinor`.
- `status`: `CREATED` | `HELD` | `SPLIT` | `PAID` | `FAILED` | `CANCELLED`.
- `createdAt`, `updatedAt`: UTC timestamps.

**Validation**: zero, negative and incorrectly rounded values are rejected;
status guards reject invalid or repeated transitions; hold and split require an
idempotency key.

**State transitions**: `CREATED -> HELD -> SPLIT -> PAID`;
`CREATED|HELD -> CANCELLED`; any active state may move to `FAILED` after a
gateway or policy error.

**Files**: `domain/payment-deal.entity.ts`,
`infrastructure/typeorm/payment-deal.schema.ts`, `payment-deal.mapper.ts`,
`payment-deal.repository.ts`, dedicated migration and subscriber files.

### DealSplit (`payments` module)

- `id`: UUID.
- `dealId`: parent deal UUID.
- `beneficiaryId`: receiving beneficiary UUID.
- `amountMinor`: positive integer; sum across splits equals net payout.
- `status`: `PENDING` | `PAID` | `FAILED`.

**Validation**: split amounts must sum to the deal net payout; beneficiary must
be verified before payout.

### Payment Operation (`payments` module)

- `operationKey`: unique per deal and operation type.
- `dealId`: related deal UUID.
- `type`: `HOLD` | `SPLIT` | `PAYOUT` | `STATUS`.
- `payloadHash`: detects conflicting reuse of the same key.
- `result`: stored gateway result for safe replay.
- `createdAt`: UTC timestamp.

**Validation**: replay with identical payload returns the stored result; reuse
with a different payload raises `PAYMENTS.IDEMPOTENCY_CONFLICT`.

### Stored File (`core` module)

- `id`, `ownerId`, `objectKey`, `contentType`, `sizeBytes`, `visibility`
  (`PUBLIC` | `PRIVATE`), `createdAt`.

**Validation**: private objects require authorization; all access goes through
the storage port backed by S3-compatible storage.

### Typed Error and Localized Message (`core` module)

- `TypedError`: `code` (for example `AUTH.INVALID_CREDENTIALS`), `category`
  (`DOMAIN` | `APPLICATION` | `SYSTEM`), typed `context`; no HTTP status or
  display text.
- `LocalizedMessage`: `code`, `locale` (`RU` | `EN`), message template and
  version.

**Validation**: every defined code has RU and EN entries; unknown codes fall
back to a generic system message and emit a warning log.

### Log Event (`core` module)

- `id`, `timestamp`, `level`, `eventType`, `correlationId`, redacted payload.

**Validation**: passwords, tokens, session IDs and raw requisites MUST NOT
appear in the payload.

## Relationships Summary

- `User 1 -> N Session`, `ExternalIdentity`, `Beneficiary`, `PaymentDeal`,
  `StoredFile`.
- `PaymentDeal 1 -> N DealSplit`; `DealSplit N -> 1 Beneficiary`.
- `PaymentDeal 1 -> N PaymentOperation`.
- `TypedError 1 -> N LocalizedMessage` (one per supported locale).
- `IUnitOfWork 1 -> N BufferedDomainEvent`; a committed event may trigger
  `0..N` cache-key invalidations; rollbacks trigger none.

## Indexes And Constraints

- Unique: `User.email`, `ExternalIdentity(provider, providerAccountId)`,
  `Beneficiary.providerExternalId` when present,
  `PaymentOperation(dealId, operationKey)`.
- Indexes: session `userId`, session expiry, deal `userId` + status,
  deal split `dealId`, beneficiary `userId`.
- Foreign keys are enforced in TypeORM schemas and migrations, not in domain
  models.
- Redis namespaces are separated (`session:*`, `cache:*`); all cache entries
  have TTL; no key registry entry targets payment deals, splits, operations or
  deal statuses.
