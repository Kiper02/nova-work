# Contract: Task Responses API

**Spec**: [spec.md](../spec.md) | **Data model**: [data-model.md](../data-model.md)  
**Related**: [tasks-api.md](./tasks-api.md), [agreements-api.md](./agreements-api.md)

## Common Rules

- Base path: `/api/v1`; authenticated session required on every route.
- Request bodies are validated with shared Zod schemas from
  `packages/shared/src/schemas/task-response.ts`.
- Response bodies use `TaskResponseDto` from
  `packages/shared/src/dto/task-response.ts`, except acceptance which returns
  `AgreementDto` from `packages/shared/src/dto/agreement.ts`.
- Collections use the same `page`/`limit` query rules and `{ data, meta }`
  envelope as [tasks-api.md](./tasks-api.md).
- Errors use the standard localized error envelope.

## `POST /tasks/:taskId/responses`

Submits the signed-in performer's response to an `OPEN`, not-owned, unexpired
task.

| Input | Type | Required | Rule |
|-------|------|----------|------|
| `proposedPriceMinor` | integer | Yes | Positive safe integer, RUB minor units |
| `proposedCompletionAt` | UTC date-time | Yes | Must be in the future |
| `message` | string | Yes | Trimmed, 1-2000 chars |

**Success**: `201` with `TaskResponseDto` (`status: SUBMITTED`).

**Errors**: `400 RESPONSES.INVALID_FIELD`, `403 RESPONSES.FORBIDDEN` for own
task, `409 RESPONSES.DUPLICATE_ACTIVE` when a row already exists for the
performer/task pair, `409 RESPONSES.INVALID_STATE` when the task is not Open or
is past deadline, `404 TASKS.NOT_FOUND`.

## `GET /tasks/:taskId/responses`

Lists all responses for a task. Only the task owner may call this route.

| Query | Type | Default | Rule |
|-------|------|---------|------|
| `status` | `TaskResponseStatus` | none | Exact status filter |
| `page` | integer | `1` | At least 1 |
| `limit` | integer | `20` | 1-100 |

**Success**: `200` with `{ data: TaskResponseDto[], meta }`; each item includes
performer display name, proposed terms, message and timestamps.

**Errors**: `403 RESPONSES.FORBIDDEN`, `404 TASKS.NOT_FOUND`.

## `PATCH /responses/:responseId`

Updates the performer's own `SUBMITTED` or `UPDATED` response while the task is
still `OPEN`. All fields are optional but at least one must be present; rules
match submission.

**Success**: `200` with `TaskResponseDto` (`status: UPDATED`).

**Errors**: `400 RESPONSES.INVALID_FIELD`, `403 RESPONSES.FORBIDDEN`,
`409 RESPONSES.INVALID_STATE`, `404 RESPONSES.NOT_FOUND`.

## `POST /responses/:responseId/withdraw`

Withdraws the performer's own active response. No request body.

**Success**: `200` with `TaskResponseDto` (`status: WITHDRAWN`).

**Errors**: `403 RESPONSES.FORBIDDEN`, `409 RESPONSES.INVALID_STATE`,
`404 RESPONSES.NOT_FOUND`.

## `POST /responses/:responseId/accept`

Owner-only acceptance. Creates the agreement atomically: accepts the response,
sets task status `IN_DEAL` and creates an `Agreement` in
`PENDING_CONFIRMATION`. No request body; initial terms come from the task and
response.

**Success**: `201` with `AgreementDto`.

**Errors**: `403 RESPONSES.FORBIDDEN`, `409 RESPONSES.INVALID_STATE` for
withdrawn/rejected responses, `409 AGREEMENTS.ALREADY_EXISTS` when the task or
response already has an agreement, `404 RESPONSES.NOT_FOUND`.

## `POST /responses/:responseId/reject`

Owner-only rejection of an active response. No request body.

**Success**: `200` with `TaskResponseDto` (`status: REJECTED`).

**Errors**: `403 RESPONSES.FORBIDDEN`, `409 RESPONSES.INVALID_STATE`,
`404 RESPONSES.NOT_FOUND`.

## `GET /responses/mine`

Lists responses submitted by the signed-in user. This literal route is
registered before `GET /responses/:responseId` if the latter is added.

| Query | Type | Default | Rule |
|-------|------|---------|------|
| `status` | `TaskResponseStatus` | none | Exact status filter |
| `page` | integer | `1` | At least 1 |
| `limit` | integer | `20` | Clients send 20 |

**Success**: `200` with `{ data: TaskResponseDto[], meta }`, including task id,
task title, proposed price and response status.

**Errors**: `400 SYSTEM.VALIDATION_FAILED`, `401 AUTH.SESSION_EXPIRED`.
