import type { UpdateTaskRequestDto } from '@shared/dto/task.js';

export interface UpdateTaskCommand {
  readonly taskId: string;
  readonly ownerId: string;
  readonly correlationId: string;
  readonly input: UpdateTaskRequestDto;
}
