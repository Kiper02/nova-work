# Research: Task Escrow Lifecycle

## R1: Task Lifecycle Status Mapping

- **Decision**: Extend the existing task status set to satisfy the spec lifecycle while preserving backward compatibility with feature 002. Canonical statuses become `DRAFT`, `OPEN` (Published), `IN_PROGRESS` (InProgress), `REVIEW`, `COMPLETED`, `CANCELLED`. `IN_DEAL` and `CLOSED` remain supported as legacy/compatibility statuses during migration; new escrow-lifecycle flows write the new statuses.
- **Rationale**: Feature 002 already shipped `DRAFT/OPEN/IN_DEAL/CLOSED/CANCELLED` across shared contracts, DB enums/checks, domain, clients, and tests. Renaming `OPEN`/`IN_DEAL` outright would be a breaking cross-feature migration. Adding `REVIEW` and `COMPLETED` satisfies FR-004/FR-014/FR-015/FR-016; mapping Published→OPEN and InProgress→IN_PROGRESS gives explicit escrow semantics.
- **Alternatives considered**: Hard rename to spec names — rejected due unnecessary breakage. Keep only 002 statuses — rejected because Review/Completed are required. Add parallel status enum — rejected due contract duplication.

## R2: Proposal Model vs Existing TaskResponse

- **Decision**: Reuse and extend the existing `TaskResponse` domain/DB contract as the proposal record. Add proposal fields required by the spec where missing (`proposedTerm`/delivery term already represented by `proposedCompletionAt`; cover message by `message`; proposed price by `proposedPriceMinor`). Keep `SUBMITTED/UPDATED/WITHDRAWN/ACCEPTED/REJECTED` statuses.
- **Rationale**: TaskResponse already implements submission, ownership, duplicate-active prevention, owner listing, and acceptance. Creating a second Proposal entity would duplicate tables/contracts and conflict with 002.
- **Alternatives considered**: New Proposal aggregate/table — rejected as duplication. Rename TaskResponse everywhere — rejected as high-churn breakage.

## R3: Escrow Deal Integration

- **Decision**: Use existing Payment domain as the escrow ledger. Extend `PaymentDeal` with escrow linkage fields: `taskId`, `proposalId`/`taskResponseId`, `customerId`, `performerId`, `beneficiaryId`, `platformCommissionMinor` (or rate+basis), `heldAt`, `releasedAt`, `failureReason`, and optional gateway reference metadata kept internal. Add a payment gateway port operation for release composition; implement `releaseFunds()` in mock adapter as atomic split+payout orchestration at use-case level through UoW, while keeping gateway calls idempotent.
- **Rationale**: PaymentDeal/MockPaymentGatewayPort/beneficiaries already exist. The spec requires hold on selection and release+split on completion. Existing gateway has hold/split/payout; release can be composed in an application use case that calls gateway operations and persists deal state atomically.
- **Alternatives considered**: New EscrowDeal aggregate — rejected because PaymentDeal already models nominal-account deals. Put gateway calls outside UoW — rejected by FR-011/FR-016.

## R4: Atomic Selection and Completion Boundaries

- **Decision**: Implement selection and completion as application use cases using `IUnitOfWork.run`. All DB state changes and idempotency records are staged in UoW. Gateway calls occur inside the UoW work function only when their effects are reconciled through idempotency records and compensating/rolled-back DB state on error; domain events/cache invalidation dispatch after commit.
- **Rationale**: Constitution XI requires atomic use-case state changes and post-commit side effects. Existing payment use cases already follow this pattern with idempotency records.
- **Alternatives considered**: Saga without atomic DB boundary — rejected by spec and constitution. DB transaction only, gateway after commit — rejected because it can expose partial business state.

## R5: Beneficiary Readiness

- **Decision**: Proposal submission requires an authenticated performer with a completed/verified beneficiary profile. Readiness is checked by querying beneficiary registry for the performer and requiring at least one verified beneficiary (or a designated default verified beneficiary) before accepting submission; selection/completion also validate beneficiary readiness.
- **Rationale**: FR-007/edge case require completed beneficiary profile. Existing beneficiary domain has verification status; payment split already requires verified beneficiaries.
- **Alternatives considered**: Allow proposal submission and check only at payout — rejected by spec. Require beneficiary verification at registration time — out of scope.

## R6: Cache Invalidation Strategy

- **Decision**: Add task/response/agreement/payment lifecycle event handling to cache invalidation subscribers/registry as needed, but comply with Constitution XII by not caching financial transactions/deal statuses as authoritative cached read models. Invalidate task detail/list read caches through domain events after commit. Reuse existing Redis/cache infrastructure and query invalidation on clients.
- **Rationale**: FR-018 requires refreshed task/task-list views. Constitution forbids caching financial deal statuses; task list/detail are read-heavy and can be invalidated.
- **Alternatives considered**: Cache deal status — rejected by constitution. Manual client-only refresh — insufficient for multi-client consistency.

## R7: API and Contract Shape

- **Decision**: Expose lifecycle endpoints under existing task/response/agreement/payment route families, using shared Zod schemas in `packages/shared` and class-based Nest DTOs/mappers. Task list keeps `page/limit` and `{ data, meta }`. Add filters/statuses needed by spec; keep existing 002 endpoints compatible where possible.
- **Rationale**: Constitution I/VI/XIV/XV and FR-019/FR-020 require shared contracts, standard Nest delivery, and paginated collections.
- **Alternatives considered**: New /escrow controller only — rejected because lifecycle spans tasks, proposals, and deals. Ad-hoc response shapes — rejected.

## R8: Error Handling and Security

- **Decision**: Use typed AppError/ApplicationError codes in shared/backend domain, map through global exception filter, and expose localized messages only. Add/extend codes for invalid task state, proposal eligibility, beneficiary readiness, escrow hold/release failure, and invalid transitions. Never expose gateway payloads/secrets.
- **Rationale**: FR-013/FR-021 and Constitution VI.
- **Alternatives considered**: Return gateway errors directly — rejected. Client-side error dictionaries — rejected.

## R9: Observability and Audit

- **Decision**: Persist immutable status events for tasks, proposals/responses, and escrow/payment deals; emit domain events after commit for cache invalidation and logs. Audit records include actor, previous/next status, reason/context, timestamp.
- **Rationale**: FR-017/FR-022/SC-006.
- **Alternatives considered**: Only current status columns — rejected; insufficient audit.

## R10: Testing Strategy

- **Decision**: Add unit tests for domain transitions and use-case atomicity; contract tests for shared schemas/endpoints; integration tests for UoW rollback, gateway failure, and cache invalidation; update Swagger contract tests. Do not add payment-status caching.
- **Rationale**: Constitution III/XI/XII and spec SC-002/SC-003/SC-006/SC-007.
- **Alternatives considered**: E2E only — rejected; insufficient for rollback/assertion of partial state.
