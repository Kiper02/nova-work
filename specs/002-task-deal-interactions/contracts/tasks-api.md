# Contract: Tasks API

**Spec**: [spec.md](../spec.md) | **Data model**: [data-model.md](../data-model.md)

## Common Rules

- Base path: `/api/v1`.
- Authentication is required for every route (`401` when absent/expired).
- Web requests use the existing HttpOnly cookie and CSRF token; mobile requests
  use the session header.
- Request bodies are validated with shared Zod schemas from
  `packages/shared/src/schemas/task.ts`; response bodies use `TaskDto` and
  `TaskDetailDto` from `packages/shared/src/dto/task.ts`.
- Timestamps are UTC ISO 8601 strings with second precision.
- Errors use `{ code, message, context?, correlationId }`. Context values are
  flat scalars only.
- Collections accept `page` and `limit` (`page >= 1`, `1 <= limit <= 100`,
  defaults `1` and `20`) and return `{ data, meta }` where `meta` has `page`,
  `limit`, `total`, `totalPages`, `hasNext`, `hasPrev`.

## `POST /tasks`

Creates a private draft for the signed-in user.

| Input | Type | Required | Rule |
|-------|------|----------|------|
| `title` | string | Yes | Trimmed, 3-120 chars |
| `description` | string | Yes | Trimmed, 10-5000 chars |
| `category` | `TaskCategory` | Yes | One of the fixed six categories |
| `budgetMinor` | integer | Yes | Positive safe integer, RUB minor units |
| `deadlineAt` | UTC date-time | Yes | Must be in the future |

**Success**: `201` with `TaskDto` (`status: DRAFT`).

**Errors**: `400 TASKS.INVALID_FIELD`, `401 AUTH.SESSION_EXPIRED`.

## `POST /tasks/:taskId/publish`

Publishes an owned draft. No request body.

**Success**: `200` with `TaskDto` (`status: OPEN`, `publishedAt` set).

**Errors**: `404 TASKS.NOT_FOUND`, `403 TASKS.FORBIDDEN`,
`409 TASKS.INVALID_STATE` when not `DRAFT`.

## `PATCH /tasks/:taskId`

Updates an owned `DRAFT` or `OPEN` task. All fields are optional but at least one
must be present; rules match `POST /tasks`.

**Success**: `200` with updated `TaskDto`.

**Errors**: `400 TASKS.INVALID_FIELD`, `403 TASKS.FORBIDDEN`,
`409 TASKS.INVALID_STATE`, `404 TASKS.NOT_FOUND`.

## `POST /tasks/:taskId/close`

Closes an owned `OPEN` task with no agreement. No request body.

**Success**: `200` with `TaskDto` (`status: CLOSED`).

**Errors**: `403 TASKS.FORBIDDEN`, `409 TASKS.INVALID_STATE`,
`404 TASKS.NOT_FOUND`.

## `POST /tasks/:taskId/cancel`

Cancels an owned `DRAFT` or `OPEN` task with no agreement. No request body.

**Success**: `200` with `TaskDto` (`status: CANCELLED`).

**Errors**: `403 TASKS.FORBIDDEN`, `409 TASKS.INVALID_STATE`,
`404 TASKS.NOT_FOUND`.

## `GET /tasks`

Lists `OPEN` tasks for signed-in performers.

| Query | Type | Default | Rule |
|-------|------|---------|------|
| `keyword` | string | none | Matches title/description, trimmed |
| `category` | `TaskCategory` | none | Exact category |
| `minBudgetMinor` | integer | none | Inclusive lower bound |
| `maxBudgetMinor` | integer | none | Inclusive upper bound |
| `deadlineBefore` | UTC date-time | none | Inclusive upper bound |
| `page` | integer | `1` | At least 1 |
| `limit` | integer | `20` | 1-100 |

**Success**: `200` with `{ data: TaskDto[], meta }`; deadline in the past is
excluded regardless of stored status.

**Errors**: `400 SYSTEM.VALIDATION_FAILED`, `401 AUTH.SESSION_EXPIRED`.

## `GET /tasks/mine`

Lists tasks owned by the signed-in user. This literal route is registered before
`GET /tasks/:taskId`.

| Query | Type | Default | Rule |
|-------|------|---------|------|
| `status` | `TaskStatus` | none | Exact status filter |
| `page` | integer | `1` | At least 1 |
| `limit` | integer | `20` | Clients send 20 |

**Success**: `200` with `{ data: TaskDto[], meta }`, including `responseCount`
for each owned task.

**Errors**: `400 SYSTEM.VALIDATION_FAILED`, `401 AUTH.SESSION_EXPIRED`.

## `GET /tasks/:taskId`

Returns task details.

**Success**: `200` with `TaskDetailDto`. Fields are the same as `TaskDto`;
`responseCount` is present only when the caller owns the task.

**Errors**: `403 TASKS.FORBIDDEN` for a non-owner requesting a `DRAFT`,
`404 TASKS.NOT_FOUND`, `401 AUTH.SESSION_EXPIRED`.
