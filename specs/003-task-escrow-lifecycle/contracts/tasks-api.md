# Tasks API Contract

## POST /api/v1/tasks

Creates a draft task.

**Auth**: required session.  
**Body**: `CreateTaskRequestDto` (`title`, `description`, `category`, `budgetMinor`, `deadlineAt`).  
**Success**: `201` `TaskDto` with `status=DRAFT`.

**Errors**: `400 SYSTEM.VALIDATION_FAILED|TASKS.INVALID_FIELD`, `401 AUTH.SESSION_EXPIRED`.

## PATCH /api/v1/tasks/:taskId

Edits a draft/editable task owned by caller.

**Auth**: required session.  
**Body**: `UpdateTaskRequestDto`.  
**Success**: `200` `TaskDto`.

**Errors**: `400`, `401`, `403 TASKS.FORBIDDEN`, `404 TASKS.NOT_FOUND`, `409 TASKS.INVALID_STATE`.

## POST /api/v1/tasks/:taskId/publish

Publishes a draft task.

**Auth**: required session, owner only.  
**Success**: `200` `TaskDto` with `status=OPEN` (Published).

**Errors**: `401`, `403`, `404`, `409 TASKS.INVALID_STATE`.

## POST /api/v1/tasks/:taskId/cancel

Cancels a task before escrow funds are released/completed.

**Auth**: required session, owner only.  
**Success**: `200` `TaskDto` with `status=CANCELLED`.

**Errors**: `401`, `403`, `404`, `409 TASKS.INVALID_STATE`.

## GET /api/v1/tasks

Lists tasks with pagination and filters.

**Auth**: optional/public as allowed by product policy; published/open tasks visible by default.  
**Query**: `ListTasksQueryDto`
- `page` default 1, min 1
- `limit` default 20, min 1, max 100
- `status` optional
- `ownerId` optional
- `category` optional
- `minBudgetMinor`, `maxBudgetMinor` optional
- `deadlineFrom`, `deadlineBefore` optional
- `keyword` optional

**Success**: `200` `{ data: TaskListItemDto[], meta: PaginationMetaDto }`.

**Errors**: `400 SYSTEM.VALIDATION_FAILED`.

## GET /api/v1/tasks/:taskId

Returns task detail.

**Auth**: required where private details are included; public for published tasks if permitted.  
**Success**: `200` `TaskDetailDto` including lifecycle status and permitted proposal/escrow summaries.

**Errors**: `401`, `403`, `404 TASKS.NOT_FOUND`.

## POST /api/v1/tasks/:taskId/review

Performer submits work for review.

**Auth**: required session; selected performer only.  
**Success**: `200` `TaskDto` with `status=REVIEW` and `reviewSubmittedAt`.

**Errors**: `401`, `403 TASKS.FORBIDDEN`, `404`, `409 TASKS.INVALID_STATE`.

## POST /api/v1/tasks/:taskId/complete

Customer confirms completion; releases escrow atomically.

**Auth**: required session; owner only.  
**Body**: optional `CompleteTaskRequestDto` (idempotency/correlation fields if needed by implementation contract).  
**Success**: `200` `TaskCompletionResultDto` containing `task` (`COMPLETED`), `deal` summary (`PAID`/released), and split summary.

**Errors**: `401`, `403`, `404`, `409 TASKS.INVALID_STATE|PAYMENTS.INVALID_DEAL_STATE`, `503 PAYMENTS.GATEWAY_UNAVAILABLE`.

## Contract Rules

- All request/response DTOs and Zod schemas live in `packages/shared`.
- Pagination envelope is always `{ data, meta }`.
- No internal gateway/provider IDs, raw payloads, or secrets in responses.
