import type { ListTasksQueryDto } from '@shared/dto/task.js';

export interface ListOpenTasksCommand {
  readonly query: ListTasksQueryDto;
}
