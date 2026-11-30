# Contract: Conversations API

**Spec**: [spec.md](../spec.md) | **Data model**: [data-model.md](../data-model.md)  
**Related**: [tasks-api.md](./tasks-api.md), [agreements-api.md](./agreements-api.md)

## Common Rules

- Base path: `/api/v1`; authenticated session required on every route.
- Request bodies are validated with shared Zod schemas from
  `packages/shared/src/schemas/conversation.ts`.
- Response bodies use `ConversationMessageDto` from
  `packages/shared/src/dto/conversation.ts`.
- Collections use the same `page`/`limit` rules and `{ data, meta }` envelope as
  [tasks-api.md](./tasks-api.md), ordered oldest-first by `createdAt`.
- Errors use the standard localized error envelope. Messages are immutable and
  never edited or deleted.

## `GET /conversations/tasks/:taskId/messages`

Lists task messages in chronological order. Visible only to the task owner and
users with a response to that task.

| Query | Type | Default | Rule |
|-------|------|---------|------|
| `page` | integer | `1` | At least 1 |
| `limit` | integer | `20` | 1-100 |

**Success**: `200` with `{ data: ConversationMessageDto[], meta }`.

**Errors**: `403 MESSAGES.FORBIDDEN`, `404 TASKS.NOT_FOUND`,
`400 SYSTEM.VALIDATION_FAILED`.

## `POST /conversations/tasks/:taskId/messages`

Posts a task-level message. The caller must be the task owner or a responder.

| Input | Type | Required | Rule |
|-------|------|----------|------|
| `message` | string | Yes | Trimmed, 1-2000 chars |

**Success**: `201` with `ConversationMessageDto` (`targetType: TASK`).

**Errors**: `400 MESSAGES.INVALID_CONTENT`, `403 MESSAGES.FORBIDDEN`,
`404 TASKS.NOT_FOUND`.

## `GET /conversations/agreements/:agreementId/messages`

Lists agreement messages in chronological order. Visible only to the two
agreement parties; history remains readable for `COMPLETED` and `CANCELLED`
agreements.

| Query | Type | Default | Rule |
|-------|------|---------|------|
| `page` | integer | `1` | At least 1 |
| `limit` | integer | `20` | 1-100 |

**Success**: `200` with `{ data: ConversationMessageDto[], meta }`.

**Errors**: `403 MESSAGES.FORBIDDEN`, `404 AGREEMENTS.NOT_FOUND`,
`400 SYSTEM.VALIDATION_FAILED`.

## `POST /conversations/agreements/:agreementId/messages`

Posts an agreement-level message. The caller must be one of the two parties and
the agreement must not be terminal.

| Input | Type | Required | Rule |
|-------|------|----------|------|
| `message` | string | Yes | Trimmed, 1-2000 chars |

**Success**: `201` with `ConversationMessageDto` (`targetType: AGREEMENT`).

**Errors**: `400 MESSAGES.INVALID_CONTENT`, `403 MESSAGES.FORBIDDEN`,
`404 AGREEMENTS.NOT_FOUND`, `409 MESSAGES.CONVERSATION_READ_ONLY` when the
agreement is `COMPLETED` or `CANCELLED`.

## Message DTO

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID string | Immutable |
| `targetType` | `TASK \| AGREEMENT` | Conversation discriminator |
| `targetId` | UUID string | Task or agreement id |
| `authorId` | UUID string | Message author |
| `authorLabel` | string | Existing account display label |
| `message` | string | Original trimmed body, 1-2000 chars |
| `createdAt` | UTC date-time string | Immutable |

## Error Codes

| Code | Meaning |
|------|---------|
| `MESSAGES.INVALID_CONTENT` | Empty, whitespace-only or over-limit message |
| `MESSAGES.FORBIDDEN` | Caller may not view or post in the conversation |
| `MESSAGES.CONVERSATION_READ_ONLY` | Agreement conversation is terminal |
| `TASKS.NOT_FOUND` | Task target does not exist |
| `AGREEMENTS.NOT_FOUND` | Agreement target does not exist |
