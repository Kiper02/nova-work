import type { UpdateTaskResponseRequestDto } from '@shared/dto/task-response.js';

export interface UpdateTaskResponseCommand {
  readonly responseId: string;
  readonly performerId: string;
  readonly correlationId: string;
  readonly input: UpdateTaskResponseRequestDto;
}
