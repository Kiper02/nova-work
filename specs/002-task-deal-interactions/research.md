# Research: Task and Deal Interactions

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)  
**Date**: 2026-11-29

## Outcome

All unknowns identified while filling Technical Context are resolved below. No
`[NEEDS CLARIFICATION]` markers remain in the plan or design artifacts.

| Initial unknown | Resolution |
|-----------------|------------|
| Single platform currency | R1 |
| Predefined task categories | R2 |
| Deadline format and timezone | R3 |
| Agreement vs existing PaymentDeal | R4 |
| 20-item personal pages vs 1-100 API limit | R5 |
| Status-event persistence shape | R6 |
| Response uniqueness rule | R7 |
| Conversation visibility and read-only rule | R8 |
| HTTP contract style | R9 |
| Error codes and localization | R10 |
| Caching policy | R11 |
| Client namespaces and query keys | R12 |
| Verification strategy | R13 |

## R1 - Currency and Money Representation

**Decision**: Use `RUB` as the single platform currency for this feature. Store
all money values as positive safe integer minor units in fields named
`amountMinor`, `budgetMinor` and `proposedPriceMinor`; do not implement currency
conversion or floating-point amounts.

**Rationale**: The spec leaves the currency to planning and excludes
multi-currency conversion. Existing payment contracts already use
`amountMinor`/`platformFeeMinor` with an uppercase three-letter currency code,
and the existing web deal wizard defaults to `RUB`. Minor units avoid rounding
errors in agreements and keep the new feature consistent with settlement data.

**Alternatives considered**:

- Major-unit decimals: rejected because binary floating point introduces
  rounding ambiguity and diverges from existing contracts.
- User-selected currency per task: rejected as out of scope; no conversion or
  multi-currency display rules were requested.
- Currency-free budget text: rejected because it cannot be validated or
  compared for filtering.

## R2 - Task Categories

**Decision**: Ship a fixed category tuple:
`DEVELOPMENT`, `DESIGN`, `MARKETING`, `COPYWRITING`, `CONSULTING`, `OTHER`.
Expose it from `packages/shared/src/constants/index.ts` as `TASK_CATEGORIES`
with a derived `TaskCategory` type and a matching `taskCategorySchema`.

**Rationale**: The spec requires a small predefined list chosen during planning
and rejects unknown categories at validation time. These six labels cover the
generic service work implied by the user request while remaining small enough to
render as filters on both clients. An `OTHER` escape hatch prevents users from
being blocked without introducing free-form taxonomy.

**Alternatives considered**:

- Free-text category: rejected because filters become unreliable and validation
  cannot reject unknown values.
- Dynamic admin-managed taxonomy: rejected because moderation is explicitly out
  of scope.
- Single generic category: rejected because keyword/category filtering would
  add little value.

## R3 - Deadline Format and Timezone

**Decision**: Accept deadlines and proposed/agreed completion targets as ISO
8601 UTC date-time strings with second precision (`YYYY-MM-DDTHH:mm:ssZ`),
normalize to UTC at the boundary, and reject values that are not in the future.
Display them in the user's locale on clients.

**Rationale**: The spec says deadlines are future date and time values. UTC
storage avoids timezone drift between web, mobile and backend; shared Zod
schemas already use `.datetime()` for timestamp fields and UTC string values in
DTOs.

**Alternatives considered**:

- Date-only values: rejected because the spec requires a completion time.
- Local timezone strings without normalization: rejected because the same task
  would render differently across clients and regions.
- Relative durations: rejected because the spec asks for an absolute deadline.

## R4 - Agreement vs Existing PaymentDeal

**Decision**: Introduce a separate `Agreement` domain for the user-facing deal.
Treat the existing `PaymentDeal` as a settlement record only. `Agreement` may
store an opaque nullable `paymentDealId` for a future settlement link, but no
agreement use case imports payment entities, ports, gateway code or beneficiary
code, and no payment use case imports agreement code. Do not change
`payment_deals`, `/api/v1/payments/*`, payment DTO names or payment query keys.

**Rationale**: `PaymentDeal` is single-owner and has settlement states
`CREATED/HELD/SPLIT/PAID/FAILED/CANCELLED`, which cannot represent two-party
confirmation, two-stage completion, cancellation reasons or task/response
lineage. The spec explicitly excludes payments, holding, splitting,
beneficiaries and external signing in FR-031 and its assumptions. A separate
aggregate keeps the payment domain compliant with Constitution IX while
preserving a clean future integration point.

**Alternatives considered**:

- Extend `PaymentDeal` with agreement fields: rejected because it mixes
  settlement mechanics with work-agreement state and breaks single-owner
  assumptions.
- Alias `PaymentDeal` as the agreement: rejected because payment statuses cannot
  express pending confirmation, completion submission or read-only
  conversations without hidden parallel state.

## R5 - Personal Page Size vs API Pagination Limit

**Decision**: Keep every collection endpoint compliant with Constitution XV:
accept `page >= 1` and `1 <= limit <= 100`, default `page=1`, `limit=20`, and
return `{ data, meta }`. The 20-item rule in FR-026 is a client view rule:
personal task, response and deal views always request `limit=20`; they do not
impose a server-side maximum of 20.

**Rationale**: Existing shared `paginationQuerySchema` already enforces the
constitutional bounds, backend `PaginationParams` mirrors them, and
`PaginationFormatterUtil` produces the required meta envelope. Interpreting
FR-026 as a UI page size satisfies the user-facing requirement without adding a
contract violation.

**Alternatives considered**:

- Tighten server `limit` to 20: rejected because it contradicts the
  constitutional `1-100` range.
- Drop page controls: rejected because SC-011 explicitly checks 20, 21 and 200
  item lists.

## R6 - Status-Event Persistence

**Decision**: Persist status history in two dedicated tables,
`task_status_events` and `agreement_status_events`, with the same logical shape:
`id`, target id, from status, to status, actor id, optional reason, occurred-at.
Share the status-event value object and validation rules in the backend `Shared`
domain, but keep aggregate-specific persistence entities, mappers and
repositories. Domain events carry identifiers only; textual history lives in
these records.

**Rationale**: Keeping history in the owning aggregate's table avoids a generic
polymorphic event store that would weaken referential integrity and make
ownership checks harder. A shared value object avoids duplicating rules.

**Alternatives considered**:

- One generic `status_events` table with `targetType`: rejected because it needs
  polymorphic foreign keys and weakens aggregate boundaries.
- No persisted history: rejected because FR-016, FR-029 and SC-014 require
  immutable, readable status history.
- Domain events as history: rejected because post-commit events are ephemeral
  and payloads must not contain user text.

## R7 - Response Uniqueness

**Decision**: Store one `TaskResponse` row per `(taskId, performerId)` pair with
a unique constraint. `SUBMITTED` and `UPDATED` responses are active; a performer
updates or withdraws that same row instead of creating a second one. `WITHDRAWN`,
`ACCEPTED` and `REJECTED` are terminal.

**Rationale**: FR-010 permits at most one active response and offers
update/withdraw rather than re-submission. A unique constraint makes the rule
enforceable under concurrent submissions; status transitions make the terminal
states explicit.

**Alternatives considered**:

- Partial unique index on active statuses only: rejected because it would allow
  a second historical row after withdrawal with ambiguous display semantics.
- Application-only duplicate check: rejected because two simultaneous requests
  could both pass.

## R8 - Conversation Visibility and Read-Only Rule

**Decision**: Use one `ConversationMessage` aggregate with a target type of
`TASK` or `AGREEMENT` and a target id. Task conversations are visible to the
task owner and performers who have submitted a response. Agreement
conversations are visible only to the two agreement parties and become read-only
when the agreement is `COMPLETED` or `CANCELLED`. Enforce these rules in use
cases; do not cache conversation authorization results.

**Rationale**: Matches FR-020 through FR-022 and SC-010. Keeping one message
shape avoids duplicate DTOs while the target discriminator keeps routes simple.
Application-layer checks keep authorization close to state transitions and
avoid stale cached ACLs.

**Alternatives considered**:

- Separate task-message and agreement-message tables with duplicated DTOs:
  rejected as unnecessary duplication.
- Public task thread for all signed-in users: rejected because FR-021 limits
  visibility to owner and responders.
- Editable/deletable messages: rejected because the spec requires immutable
  history.

## R9 - HTTP Contract Style

**Decision**: Expose standard NestJS controllers under `/api/v1` with
resource-oriented routes for tasks, task responses, agreements and
conversations. Validate every request with shared Zod schemas; return shared DTO
shapes. Collections use `{ data, meta }`; errors use the existing
`{ code, message, context?, correlationId }` envelope. Document contracts in
`specs/002-task-deal-interactions/contracts/`.

**Rationale**: Constitution XV forbids custom route registries and requires
Swagger from controllers/DTOs. Existing controllers already follow this style,
and both clients consume shared schemas directly.

**Alternatives considered**:

- GraphQL or RPC-style action routes: rejected because they would introduce a
  new delivery mechanism not present in the monorepo.
- Undocumented client-specific endpoints: rejected because both web and mobile
  must use one contract.

## R10 - Error Codes and Localization

**Decision**: Add stable dotted error codes in the `TASKS.*`, `RESPONSES.*`,
`AGREEMENTS.*` and `MESSAGES.*` namespaces to both
`packages/shared/src/errors/error-codes.ts` and
`apps/backend/src/core/domain/Shared/error-code.ts`, then add RU/EN messages to
the backend locale dictionaries. Error context stays flat and scalar. Clients
display the server `message` only.

**Rationale**: Constitution VI and FR-028 require typed codes without HTTP or
display text in core, localized messages from one server dictionary, and no
client-side dictionaries. Existing filter and locale infrastructure already
implements the precedence chain.

**Alternatives considered**:

- Reusing `SYSTEM.VALIDATION_FAILED` for every failure: rejected because the
  spec requires rule-specific explanations.
- Client-side error dictionaries: rejected by the constitution and prior spec.
- Nested error context objects: rejected because the shared error envelope
  permits only scalar values.

## R11 - Caching Policy

**Decision**: Add no new backend cache keys. Tasks, responses, agreements,
statuses, status events and conversations are always read from PostgreSQL.
Reuse Redis only for the existing session and user-profile/locale data. On the
clients, add dedicated TanStack Query keys and invalidate affected families
after every mutation.

**Rationale**: Constitution XII forbids caching deal statuses and financial
values. The existing `CacheKeyRegistry` already rejects fragments such as
`deal`, `status`, `money` and `operation`. Authoritative reads avoid stale
agreement state.

**Alternatives considered**:

- Cache-aside for open-task lists: rejected because response counts and task
  status change frequently and the expected volume does not justify it.
- Extending payment cache invalidation with agreement events: rejected because
  it conflates two domains.

## R12 - Client Namespaces and Query Keys

**Decision**: Use `task`, `task-response` and `agreement` slices on both
clients. Keep the existing `deal` slice for payment deals. Add query-key families
`tasks`, `responses`, `agreements` and `conversations`; never reuse the payment
`deals` keys. Add mutation kinds for task creation/publishing/update/cancel,
response submit/update/withdraw/accept/reject, agreement create/confirm/reject/
cancel/complete and message posting.

**Rationale**: Both clients already use FSD and a typed `QueryKeyFactory`. The
existing `DealDto`/`DealStatus` names belong to payments, so a distinct
`AgreementDto`/`AgreementStatus` namespace avoids type collisions and incorrect
cache invalidation.

**Alternatives considered**:

- Reuse the payment `deal` slices: rejected because it would show payment
  settlement status where work-agreement status is required.
- Keep page-local state for lists: rejected because Constitution XII mandates
  TanStack Query for server state.

## R13 - Verification Strategy

**Decision**: Verify in four layers:
1. Domain/use-case unit tests for validation, ownership, uniqueness and status
   transitions.
2. HTTP contract tests through `createTestApp()` for routes, DTO parsing,
   pagination envelopes, localized errors and authorization.
3. Integration tests for `IUnitOfWork` rollback and post-commit event behavior.
4. Client contract and FSD boundary tests for shared schemas, query keys and
   import rules.

**Rationale**: Existing test folders and helpers already support these layers.
Constitution requirements and success criteria map directly to them.

**Alternatives considered**:

- End-to-end-only testing: rejected because it cannot isolate rollback,
  transition and authorization rules cheaply.
- Manual-only validation: rejected because SC-003 through SC-014 require
  repeatable measurement.

## Post-Research Gate

**Result**: PASS. No unresolved technical choices remain; Phase 1 design can
proceed directly from these decisions.
