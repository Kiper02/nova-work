import type { ListMyTasksQueryDto, TaskDetailDto } from '@shared/dto/task.js';

export interface ListMyTasksCommand {
  readonly ownerId: string;
  readonly query: ListMyTasksQueryDto;
}

export type MyTaskListItem = TaskDetailDto & {
  readonly responseCount: number;
};
