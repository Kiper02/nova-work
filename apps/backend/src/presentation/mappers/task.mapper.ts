import { randomUUID } from 'node:crypto';
import {
  createTaskSchema,
  listMyTasksQuerySchema,
  listTasksQuerySchema,
  TaskDetailDtoSchema,
  TaskDtoSchema,
  updateTaskSchema,
} from '@shared/schemas/task.js';
import type { TaskDetailDto, TaskDto } from '@shared/dto/task.js';
import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import { isJsonValue, type JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import type { PaginatedResult } from '../../core/domain/Shared/value-objects/paginated-result.js';
import type { CreateTaskCommand } from '../../core/use-cases/task/create-task.use-case.types.js';
import type { ListMyTasksCommand } from '../../core/use-cases/task/list-my-tasks.use-case.types.js';
import type { ListOpenTasksCommand } from '../../core/use-cases/task/list-open-tasks.use-case.types.js';
import type { UpdateTaskCommand } from '../../core/use-cases/task/update-task.use-case.types.js';
import type { HttpRequestLike } from '../http/request.js';
import { SessionHttpSupport } from '../http/session-http.support.js';
import { PaginationFormatter } from '../utils/pagination-formatter.js';
import { HttpMapper } from './http.mapper.js';

const RESPONSE_BODY_OPTIONS = { code: 'SYSTEM.VALIDATION_FAILED', field: 'response' } as const;

function firstField(issues: readonly { readonly path: readonly (string | number)[] }[]): string {
  const path = issues[0]?.path;
  return path === undefined || path.length === 0 ? 'request' : String(path[0]);
}

export class TaskMapper {
  static toCorrelationId(request: HttpRequestLike): string {
    return SessionHttpSupport.readHeader(request.headers, 'x-correlation-id') ?? randomUUID();
  }

  static toCreateInput(
    ownerId: string,
    body: unknown,
    request: HttpRequestLike,
  ): CreateTaskCommand {
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApplicationError('TASKS.INVALID_FIELD', { field: firstField(parsed.error.issues) });
    }
    return { ownerId, correlationId: TaskMapper.toCorrelationId(request), input: parsed.data };
  }

  static toUpdateInput(
    taskId: string,
    ownerId: string,
    body: unknown,
    request: HttpRequestLike,
  ): UpdateTaskCommand {
    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApplicationError('TASKS.INVALID_FIELD', { field: firstField(parsed.error.issues) });
    }
    return {
      taskId,
      ownerId,
      correlationId: TaskMapper.toCorrelationId(request),
      input: parsed.data,
    };
  }

  static toListOpenInput(query: unknown): ListOpenTasksCommand {
    const parsed = listTasksQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: firstField(parsed.error.issues),
      });
    }
    return { query: parsed.data };
  }

  static toListMineInput(ownerId: string, query: unknown): ListMyTasksCommand {
    const parsed = listMyTasksQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: firstField(parsed.error.issues),
      });
    }
    return { ownerId, query: parsed.data };
  }

  static toResponse(task: unknown): JsonValue {
    if (isJsonValue(task) && typeof task === 'object' && task !== null && 'responseCount' in task) {
      return HttpMapper.toJsonBody(TaskDetailDtoSchema.parse(task), RESPONSE_BODY_OPTIONS);
    }
    return HttpMapper.toJsonBody(TaskDtoSchema.parse(task), RESPONSE_BODY_OPTIONS);
  }

  static toPaginatedResponse(result: PaginatedResult<TaskDto | TaskDetailDto>): JsonValue {
    const formatted = PaginationFormatter.format(result, (task) =>
      TaskDetailDtoSchema.parse(task),
    );
    return HttpMapper.toJsonBody(formatted, RESPONSE_BODY_OPTIONS);
  }
}
