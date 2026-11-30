import type { ListTaskResponsesQueryDto } from '@shared/dto/task-response.js';

export interface ListTaskResponsesCommand {
  readonly taskId: string;
  readonly ownerId: string;
  readonly query: ListTaskResponsesQueryDto;
}
