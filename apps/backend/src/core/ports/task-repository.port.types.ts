import type { StatusEventDto } from '@shared/dto/agreement.js';
import type { ListMyTasksQueryDto, ListTasksQueryDto, TaskDto } from '@shared/dto/task.js';

export type TaskRecord = TaskDto;

export interface TaskStatusEventRecord extends StatusEventDto {
  readonly id: string;
  readonly taskId: string;
}

export type ListOpenTasksQuery = Omit<ListTasksQueryDto, 'page' | 'limit'> & {
  readonly page: number;
  readonly limit: number;
};

export type ListMyTasksQuery = Omit<ListMyTasksQueryDto, 'page' | 'limit'> & {
  readonly page: number;
  readonly limit: number;
};
