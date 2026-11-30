import type { IHttpClient } from '@shared/contracts/http-client.port.js';
import type { PaginationMetaDto } from '@shared/dto/common.js';
import type {
  CreateTaskResponseRequestDto,
  ListTaskResponsesQueryDto,
  TaskResponseDto,
  UpdateTaskResponseRequestDto,
} from '@shared/dto/task-response.js';
import { paginatedDtoSchema } from '@shared/schemas/pagination.js';
import {
  listMyResponsesQuerySchema,
  listTaskResponsesQuerySchema,
  submitTaskResponseSchema,
  TaskResponseDtoSchema,
  updateTaskResponseSchema,
} from '@shared/schemas/task-response.js';
import type { z } from 'zod';
import { getMobileHttpClient } from '../../../shared/api/client.js';

export type ListTaskResponsesInput = z.input<typeof listTaskResponsesQuerySchema>;
export type ListMyResponsesInput = z.input<typeof listMyResponsesQuerySchema>;

export interface TaskResponsePage {
  readonly data: readonly TaskResponseDto[];
  readonly meta: PaginationMetaDto;
}

function taskResponsesPath(taskId: string): string {
  return `/tasks/${encodeURIComponent(taskId)}/responses`;
}

function responsePath(responseId: string): string {
  return `/responses/${encodeURIComponent(responseId)}`;
}

function queryString(values: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }
  return parts.length === 0 ? '' : `?${parts.join('&')}`;
}

export class TaskResponseApi {
  constructor(private readonly http: IHttpClient) {}

  async submit(taskId: string, input: CreateTaskResponseRequestDto): Promise<TaskResponseDto> {
    return TaskResponseDtoSchema.parse(
      await this.http.post(taskResponsesPath(taskId), submitTaskResponseSchema.parse(input)),
    );
  }

  async update(responseId: string, input: UpdateTaskResponseRequestDto): Promise<TaskResponseDto> {
    return TaskResponseDtoSchema.parse(
      await this.http.patch(responsePath(responseId), updateTaskResponseSchema.parse(input)),
    );
  }

  async withdraw(responseId: string): Promise<TaskResponseDto> {
    return TaskResponseDtoSchema.parse(
      await this.http.post(`${responsePath(responseId)}/withdraw`),
    );
  }

  async reject(responseId: string): Promise<TaskResponseDto> {
    return TaskResponseDtoSchema.parse(await this.http.post(`${responsePath(responseId)}/reject`));
  }

  async list(taskId: string, query: ListTaskResponsesInput = {}): Promise<TaskResponsePage> {
    const params: ListTaskResponsesQueryDto = listTaskResponsesQuerySchema.parse(query);
    const payload = paginatedDtoSchema(TaskResponseDtoSchema).parse(
      await this.http.get(
        `${taskResponsesPath(taskId)}${queryString({
          status: params.status,
          page: params.page,
          limit: params.limit,
        })}`,
      ),
    );
    return { data: payload.data, meta: payload.meta };
  }

  async listForTask(taskId: string, query: ListTaskResponsesInput = {}): Promise<TaskResponsePage> {
    return this.list(taskId, query);
  }

  async listMine(query: ListMyResponsesInput = {}): Promise<TaskResponsePage> {
    const params: ListTaskResponsesQueryDto = listMyResponsesQuerySchema.parse(query);
    const payload = paginatedDtoSchema(TaskResponseDtoSchema).parse(
      await this.http.get(
        `/responses/mine${queryString({
          status: params.status,
          page: params.page,
          limit: params.limit,
        })}`,
      ),
    );
    return { data: payload.data, meta: payload.meta };
  }
}

export const taskResponseApi = new TaskResponseApi(getMobileHttpClient());
