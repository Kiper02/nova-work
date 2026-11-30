import type { CreateTaskRequestDto } from '@shared/dto/task.js';

export interface CreateTaskCommand {
  readonly ownerId: string;
  readonly correlationId: string;
  readonly input: CreateTaskRequestDto;
}
