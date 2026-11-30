import type { IHttpClient } from '@shared/contracts/http-client.port';
import type { PaginatedDto } from '@shared/dto/common';
import type {
  CreateTaskRequestDto,
  ListMyTasksQueryDto,
  ListTasksQueryDto,
  UpdateTaskRequestDto,
} from '@shared/dto/task';
import { paginatedDtoSchema } from '@shared/schemas/pagination';
import {
  createTaskSchema,
  listMyTasksQuerySchema,
  listTasksQuerySchema,
  TaskDetailDtoSchema,
  taskIdSchema,
  updateTaskSchema,
} from '@shared/schemas/task';
import { getWebHttpClient } from '../../../shared/api/client';
import { mapTaskDto, mapTaskPageDto, type TaskEntityView } from './task.mapper';

function toQueryString(query: ListTasksQueryDto | ListMyTasksQueryDto): string {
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

export class TaskApi {
  constructor(private readonly http: IHttpClient) {}

  async create(input: CreateTaskRequestDto): Promise<TaskEntityView> {
    const body = createTaskSchema.parse(input);
    return mapTaskDto(TaskDetailDtoSchema.parse(await this.http.post('/tasks', body)));
  }

  async publish(taskId: string): Promise<TaskEntityView> {
    const id = taskIdSchema.parse(taskId);
    return mapTaskDto(
      TaskDetailDtoSchema.parse(
        await this.http.post(`/tasks/${encodeURIComponent(id)}/publish`, {}),
      ),
    );
  }

  async update(taskId: string, input: UpdateTaskRequestDto): Promise<TaskEntityView> {
    const id = taskIdSchema.parse(taskId);
    const body = updateTaskSchema.parse(input);
    return mapTaskDto(
      TaskDetailDtoSchema.parse(await this.http.patch(`/tasks/${encodeURIComponent(id)}`, body)),
    );
  }

  async close(taskId: string): Promise<TaskEntityView> {
    const id = taskIdSchema.parse(taskId);
    return mapTaskDto(
      TaskDetailDtoSchema.parse(await this.http.post(`/tasks/${encodeURIComponent(id)}/close`, {})),
    );
  }

  async cancel(taskId: string): Promise<TaskEntityView> {
    const id = taskIdSchema.parse(taskId);
    return mapTaskDto(
      TaskDetailDtoSchema.parse(
        await this.http.post(`/tasks/${encodeURIComponent(id)}/cancel`, {}),
      ),
    );
  }

  async listOpen(query: ListTasksQueryDto): Promise<PaginatedDto<TaskEntityView>> {
    const params = listTasksQuerySchema.parse(query);
    const payload = paginatedDtoSchema(TaskDetailDtoSchema).parse(
      await this.http.get(`/tasks${toQueryString(params)}`),
    );
    return mapTaskPageDto(payload);
  }

  async listMine(query: ListMyTasksQueryDto): Promise<PaginatedDto<TaskEntityView>> {
    const params = listMyTasksQuerySchema.parse(query);
    const payload = paginatedDtoSchema(TaskDetailDtoSchema).parse(
      await this.http.get(`/tasks/mine${toQueryString(params)}`),
    );
    return mapTaskPageDto(payload);
  }

  async get(taskId: string): Promise<TaskEntityView> {
    const id = taskIdSchema.parse(taskId);
    return mapTaskDto(
      TaskDetailDtoSchema.parse(await this.http.get(`/tasks/${encodeURIComponent(id)}`)),
    );
  }
}

export const taskApi = new TaskApi(getWebHttpClient());

export type { TaskEntityView } from './task.mapper';
