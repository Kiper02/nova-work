import type { IHttpClient } from '@shared/contracts/http-client.port';
import type { PaginatedDto } from '@shared/dto/common';
import type {
  CreateTaskResponseRequestDto,
  ListMyResponsesQueryDto,
  ListTaskResponsesQueryDto,
  TaskResponseDto,
  UpdateTaskResponseRequestDto,
} from '@shared/dto/task-response';
import { paginatedDtoSchema } from '@shared/schemas/pagination';
import { taskIdSchema } from '@shared/schemas/task';
import {
  listMyResponsesQuerySchema,
  listTaskResponsesQuerySchema,
  submitTaskResponseSchema,
  taskResponseIdSchema,
  TaskResponseDtoSchema,
  updateTaskResponseSchema,
} from '@shared/schemas/task-response';
import { getWebHttpClient } from '../../../shared/api/client';

export interface TaskResponseEntityView {
  readonly id: string;
  readonly taskId: string;
  readonly performerId: string;
  readonly proposedPriceMinor: number;
  readonly proposedCompletionAt: string;
  readonly message: string;
  readonly status: TaskResponseDto['status'];
  readonly submittedAt: string;
  readonly updatedAt: string;
}

export function mapTaskResponseDto(dto: TaskResponseDto): TaskResponseEntityView {
  return {
    id: dto.id,
    taskId: dto.taskId,
    performerId: dto.performerId,
    proposedPriceMinor: dto.proposedPriceMinor,
    proposedCompletionAt: dto.proposedCompletionAt,
    message: dto.message,
    status: dto.status,
    submittedAt: dto.submittedAt,
    updatedAt: dto.updatedAt,
  };
}

export function mapTaskResponsePageDto(
  dto: PaginatedDto<TaskResponseDto>,
): PaginatedDto<TaskResponseEntityView> {
  return {
    data: dto.data.map(mapTaskResponseDto),
    meta: dto.meta,
  };
}

function toQueryString(query: ListTaskResponsesQueryDto | ListMyResponsesQueryDto): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(query)) {
    const value: unknown = Reflect.get(query, key);
    if (typeof value === 'string' || typeof value === 'number') {
      params.set(key, String(value));
    }
  }
  const serialized = params.toString();
  return serialized.length === 0 ? '' : `?${serialized}`;
}

export class TaskResponseApi {
  constructor(private readonly http: IHttpClient) {}

  async submit(
    taskId: string,
    input: CreateTaskResponseRequestDto,
  ): Promise<TaskResponseEntityView> {
    const id = taskIdSchema.parse(taskId);
    const body = submitTaskResponseSchema.parse(input);
    return mapTaskResponseDto(
      TaskResponseDtoSchema.parse(
        await this.http.post(`/tasks/${encodeURIComponent(id)}/responses`, body),
      ),
    );
  }

  async listForTask(
    taskId: string,
    query: ListTaskResponsesQueryDto,
  ): Promise<PaginatedDto<TaskResponseEntityView>> {
    const id = taskIdSchema.parse(taskId);
    const params = listTaskResponsesQuerySchema.parse(query);
    const payload = paginatedDtoSchema(TaskResponseDtoSchema).parse(
      await this.http.get(`/tasks/${encodeURIComponent(id)}/responses${toQueryString(params)}`),
    );
    return mapTaskResponsePageDto(payload);
  }

  async listMine(query: ListMyResponsesQueryDto): Promise<PaginatedDto<TaskResponseEntityView>> {
    const params = listMyResponsesQuerySchema.parse(query);
    const payload = paginatedDtoSchema(TaskResponseDtoSchema).parse(
      await this.http.get(`/responses/mine${toQueryString(params)}`),
    );
    return mapTaskResponsePageDto(payload);
  }

  async update(
    responseId: string,
    input: UpdateTaskResponseRequestDto,
  ): Promise<TaskResponseEntityView> {
    const id = taskResponseIdSchema.parse(responseId);
    const body = updateTaskResponseSchema.parse(input);
    return mapTaskResponseDto(
      TaskResponseDtoSchema.parse(
        await this.http.patch(`/responses/${encodeURIComponent(id)}`, body),
      ),
    );
  }

  async withdraw(responseId: string): Promise<TaskResponseEntityView> {
    const id = taskResponseIdSchema.parse(responseId);
    return mapTaskResponseDto(
      TaskResponseDtoSchema.parse(
        await this.http.post(`/responses/${encodeURIComponent(id)}/withdraw`, {}),
      ),
    );
  }

  async reject(responseId: string): Promise<TaskResponseEntityView> {
    const id = taskResponseIdSchema.parse(responseId);
    return mapTaskResponseDto(
      TaskResponseDtoSchema.parse(
        await this.http.post(`/responses/${encodeURIComponent(id)}/reject`, {}),
      ),
    );
  }
}

export const taskResponseApi = new TaskResponseApi(getWebHttpClient());
