import type { IHttpClient } from '@shared/contracts/http-client.port.js';
import type {
  CreateTaskRequestDto,
  ListMyTasksQueryDto,
  ListTasksQueryDto,
  UpdateTaskRequestDto,
} from '@shared/dto/task.js';
import { paginatedDtoSchema } from '@shared/schemas/pagination.js';
import {
  createTaskSchema,
  listMyTasksQuerySchema,
  listTasksQuerySchema,
  TaskDtoSchema,
  TaskDetailDtoSchema,
  updateTaskSchema,
} from '@shared/schemas/task.js';
import type { z } from 'zod';
import { getMobileHttpClient } from '../../../shared/api/client.js';
import { mapTaskDto, mapTaskPage, type TaskEntityView, type TaskPage } from './task.mapper.js';

export type ListTasksInput = z.input<typeof listTasksQuerySchema>;
export type ListMyTasksInput = z.input<typeof listMyTasksQuerySchema>;
type TaskStatusAction = 'publish' | 'close' | 'cancel';

export type { TaskEntityView, TaskPage };

function path(taskId: string): string {
  return `/tasks/${encodeURIComponent(taskId)}`;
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

export class TaskApi {
  constructor(private readonly http: IHttpClient) {}

  async create(input: CreateTaskRequestDto): Promise<TaskEntityView> {
    const payload = TaskDtoSchema.parse(
      await this.http.post('/tasks', createTaskSchema.parse(input)),
    );
    return mapTaskDto(payload);
  }

  async update(taskId: string, input: UpdateTaskRequestDto): Promise<TaskEntityView> {
    const payload = TaskDtoSchema.parse(
      await this.http.patch(path(taskId), updateTaskSchema.parse(input)),
    );
    return mapTaskDto(payload);
  }

  async publish(taskId: string): Promise<TaskEntityView> {
    return this.statusAction(taskId, 'publish');
  }

  async close(taskId: string): Promise<TaskEntityView> {
    return this.statusAction(taskId, 'close');
  }

  async cancel(taskId: string): Promise<TaskEntityView> {
    return this.statusAction(taskId, 'cancel');
  }

  async get(taskId: string): Promise<TaskEntityView> {
    return mapTaskDto(TaskDetailDtoSchema.parse(await this.http.get(path(taskId))));
  }

  async list(query: ListTasksInput = {}): Promise<TaskPage> {
    const params: ListTasksQueryDto = listTasksQuerySchema.parse(query);
    const payload = paginatedDtoSchema(TaskDetailDtoSchema).parse(
      await this.http.get(
        `/tasks${queryString({
          keyword: params.keyword,
          category: params.category,
          minBudgetMinor: params.minBudgetMinor,
          maxBudgetMinor: params.maxBudgetMinor,
          deadlineBefore: params.deadlineBefore,
          page: params.page,
          limit: params.limit,
        })}`,
      ),
    );
    return mapTaskPage(payload);
  }

  async listMine(query: ListMyTasksInput = {}): Promise<TaskPage> {
    const params: ListMyTasksQueryDto = listMyTasksQuerySchema.parse(query);
    const payload = paginatedDtoSchema(TaskDetailDtoSchema).parse(
      await this.http.get(
        `/tasks/mine${queryString({
          status: params.status,
          page: params.page,
          limit: params.limit,
        })}`,
      ),
    );
    return mapTaskPage(payload);
  }

  private async statusAction(taskId: string, action: TaskStatusAction): Promise<TaskEntityView> {
    const payload = TaskDtoSchema.parse(await this.http.post(`${path(taskId)}/${action}`));
    return mapTaskDto(payload);
  }
}

export const taskApi = new TaskApi(getMobileHttpClient());
