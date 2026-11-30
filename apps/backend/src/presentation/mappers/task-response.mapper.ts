import { randomUUID } from 'node:crypto';
import type { TaskResponseDto } from '@shared/dto/task-response.js';
import {
  listMyResponsesQuerySchema,
  listTaskResponsesQuerySchema,
  submitTaskResponseSchema,
  TaskResponseDtoSchema,
  updateTaskResponseSchema,
} from '@shared/schemas/task-response.js';
import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import { isJsonValue, type JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import type { PaginatedResult } from '../../core/domain/Shared/value-objects/paginated-result.js';
import type {
  ListMyResponsesCommand,
  MyTaskResponseListItem,
} from '../../core/use-cases/task-response/list-my-responses.use-case.types.js';
import type { ListTaskResponsesCommand } from '../../core/use-cases/task-response/list-task-responses.use-case.types.js';
import type { SubmitTaskResponseCommand } from '../../core/use-cases/task-response/submit-task-response.use-case.types.js';
import type { UpdateTaskResponseCommand } from '../../core/use-cases/task-response/update-task-response.use-case.types.js';
import type { HttpRequestLike } from '../http/request.js';
import { SessionHttpSupport } from '../http/session-http.support.js';
import { PaginationFormatter } from '../utils/pagination-formatter.js';
import { HttpMapper } from './http.mapper.js';

const RESPONSE_BODY_OPTIONS = { code: 'SYSTEM.VALIDATION_FAILED', field: 'response' } as const;

function firstField(issues: readonly { readonly path: readonly (string | number)[] }[]): string {
  const path = issues[0]?.path;
  return path === undefined || path.length === 0 ? 'request' : String(path[0]);
}

export class TaskResponseMapper {
  static toCorrelationId(request: HttpRequestLike): string {
    return SessionHttpSupport.readHeader(request.headers, 'x-correlation-id') ?? randomUUID();
  }

  static toSubmitInput(
    taskId: string,
    performerId: string,
    body: unknown,
    request: HttpRequestLike,
  ): SubmitTaskResponseCommand {
    const parsed = submitTaskResponseSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApplicationError('RESPONSES.INVALID_FIELD', {
        field: firstField(parsed.error.issues),
      });
    }
    return {
      taskId,
      performerId,
      correlationId: TaskResponseMapper.toCorrelationId(request),
      input: parsed.data,
    };
  }

  static toUpdateInput(
    responseId: string,
    performerId: string,
    body: unknown,
    request: HttpRequestLike,
  ): UpdateTaskResponseCommand {
    const parsed = updateTaskResponseSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApplicationError('RESPONSES.INVALID_FIELD', {
        field: firstField(parsed.error.issues),
      });
    }
    return {
      responseId,
      performerId,
      correlationId: TaskResponseMapper.toCorrelationId(request),
      input: parsed.data,
    };
  }

  static toListInput(taskId: string, ownerId: string, query: unknown): ListTaskResponsesCommand {
    const parsed = listTaskResponsesQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: firstField(parsed.error.issues),
      });
    }
    return { taskId, ownerId, query: parsed.data };
  }

  static toListMineInput(performerId: string, query: unknown): ListMyResponsesCommand {
    const parsed = listMyResponsesQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: firstField(parsed.error.issues),
      });
    }
    return { performerId, query: parsed.data };
  }

  static toResponse(value: unknown): JsonValue {
    if (!isJsonValue(value)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'response' });
    }
    return HttpMapper.toJsonBody(this.toDto(value), RESPONSE_BODY_OPTIONS);
  }

  static toPaginatedResponse(result: PaginatedResult<TaskResponseDto>): JsonValue {
    const formatted = PaginationFormatter.format(result, (response) => this.toDto(response));
    return HttpMapper.toJsonBody(formatted, RESPONSE_BODY_OPTIONS);
  }

  private static toDto(value: unknown): TaskResponseDto {
    const parsed = TaskResponseDtoSchema.parse(value);
    return {
      ...parsed,
      performerDisplayName: parsed.performerDisplayName ?? parsed.performerId,
    };
  }

  static toMyPaginatedResponse(result: PaginatedResult<MyTaskResponseListItem>): JsonValue {
    const formatted = PaginationFormatter.format(result, (response) => this.toDto(response));
    return HttpMapper.toJsonBody(formatted, RESPONSE_BODY_OPTIONS);
  }
}
