import type { ListMyResponsesQueryDto, TaskResponseDto } from '@shared/dto/task-response.js';

export interface ListMyResponsesCommand {
  readonly performerId: string;
  readonly query: ListMyResponsesQueryDto;
}

export type MyTaskResponseListItem = TaskResponseDto & {
  readonly taskTitle: string;
};
