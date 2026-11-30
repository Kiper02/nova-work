# Quickstart: Task and Deal Interactions

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) |
**Research**: [research.md](./research.md)  
**Data model**: [data-model.md](./data-model.md) | **Contracts**: [contracts/](./contracts/)

This is a validation guide for the implemented feature. It references the
contracts and data model instead of repeating their field lists.

## Prerequisites

- Node.js LTS, pnpm and Docker with the Compose plugin installed.
- Ports for PostgreSQL, Redis, MinIO, backend, web and Expo are free.
- Two distinct test accounts are available: a customer and a performer.

## Setup

1. From the repository root, copy the environment template:
   `cp .env.example .env`. Keep placeholder secrets; the backend self-check
   rejects committed real values.
2. Install workspaces: `pnpm install`.
3. Start PostgreSQL and Redis: `docker compose up -d --wait`.
4. Start the optional local storage profile used by the existing environment:
   `docker compose --profile storage up -d --build minio minio-init`.
5. Apply migrations, including the six new task/agreement tables:
   `pnpm --filter backend migration:run`.
6. Start applications: `pnpm dev`. Backend is on `http://localhost:3001`, web
   on `http://localhost:3002`; the backend still answers `GET /health`.

Expected: containers are healthy, migrations apply in the order listed in
[data-model.md](./data-model.md), and both clients start with existing session
flows intact.

## Automated Gates

Run from the repository root:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm format:check`
- `pnpm test`
- `pnpm --filter backend test:integration`
- `pnpm --filter backend test:e2e`
- `pnpm --filter web test`
- `pnpm --filter mobile test`

Expected: zero lint/type/format errors; unit, contract and client boundary tests
pass; integration tests verify rollback and post-commit behavior; HTTP contracts
match [tasks-api.md](./contracts/tasks-api.md),
[task-responses-api.md](./contracts/task-responses-api.md),
[agreements-api.md](./contracts/agreements-api.md) and
[conversations-api.md](./contracts/conversations-api.md).

## Validation Scenarios

### 1. Baseline sessions

Register and sign in as customer and performer on web and mobile. Confirm no
task/agreement action succeeds without a session and that existing cookie and
header transports still resolve the same account.

### 2. Task publication and validation

Submit a task with an empty title, invalid category, non-positive budget and
past deadline; confirm each is rejected with a field-specific localized message.
Save a draft, verify only the owner can see it, then publish it and confirm it
appears in `GET /tasks` with `OPEN` status. See [tasks-api.md](./contracts/tasks-api.md).

### 3. Search and submit a response

As performer, filter open tasks by keyword, category, budget range and deadline.
Submit a response with price, completion time and message; verify the owner sees
it. Submit a second response for the same task and confirm
`RESPONSES.DUPLICATE_ACTIVE`. Verify own-task and closed-task responses are
denied. See [task-responses-api.md](./contracts/task-responses-api.md).

### 4. Accept a response and create an agreement

As customer, accept one of two responses. Confirm the response becomes
`ACCEPTED`, the task becomes `IN_DEAL`, and an agreement is created in
`PENDING_CONFIRMATION` with original response terms and final terms both
visible. Try to accept the other response and confirm no second agreement is
created. See [agreements-api.md](./contracts/agreements-api.md).

### 5. Confirm and complete

Confirm from one party and verify the agreement remains pending with the other
action still requested. Confirm from the second party and verify `ACTIVE`.
Submit completion as performer, accept as customer, and verify `COMPLETED`,
`completedAt` and the chronological `statusEvents`. Repeating a status action
must return `409`.

### 6. Reject and cancel

Create a fresh agreement, reject pending terms with a reason and verify
`CANCELLED`. Create another, activate it, cancel from either party with a reason
and verify progress actions are blocked, history is readable and the original
task is `CLOSED`.

### 7. Conversations

Post a task message as owner and responder; verify a signed-in non-responder
cannot read or post. Create an agreement, post a message as each party, verify
no third party can read it, then complete/cancel the agreement and confirm new
messages return `MESSAGES.CONVERSATION_READ_ONLY` while history remains visible.
See [conversations-api.md](./contracts/conversations-api.md).

### 8. Personal lists and pagination

Populate more than 21 tasks, responses and agreements across two accounts.
Verify `GET /tasks/mine`, `GET /responses/mine` and `GET /agreements/mine` show
only the caller's items, status filters match result counts, and page controls
are correct for 0, 20, 21 and 200 items. Open another user's id directly and
confirm a not-found/denied message.

### 9. Localized errors and client display

Set profile locale to Russian with an English request language and trigger a
task validation error; confirm the Russian, field-specific `message`. Repeat
without a profile locale for English and with an unsupported header for the
default. Confirm web shows a toast and mobile shows an alert using only the
server `message`, with no client-side dictionary.

### 10. Atomic state changes and post-commit events

Inject a failure while saving the accepted response and agreement. Confirm no
task status change, response status change, agreement row or status event
remains, and no event is dispatched. Repeat successfully and confirm exactly one
post-commit dispatch for the committed changes. See
[data-model.md](./data-model.md).

### 11. Payment and cache isolation

After the full agreement journey, confirm no `payment_deals`, `deal_splits`,
`payment_operations` or `beneficiaries` rows changed and no backend cache key
was created for tasks, responses, agreements, statuses or conversations.
Confirm payment client query keys (`deals.*`) were not invalidated by agreement
mutations; agreement keys were.

### 12. Web/mobile parity

Complete the create-task → respond → accept → confirm → complete journey once on
web and once on mobile. Confirm both clients show the same statuses and terms,
and every mutation invalidates the relevant task/response/agreement/conversation
query families.

## Exit Criteria

All automated gates pass and every scenario completes with the expected
outcome. Failed gates or unresolved contract mismatches block
`/speckit.tasks` and implementation sign-off.
