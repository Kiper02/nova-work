import type { SubmitTaskResponseRequestDto } from '@shared/dto/task-response.js';

export interface SubmitTaskResponseCommand {
  readonly taskId: string;
  readonly performerId: string;
  readonly correlationId: string;
  readonly input: SubmitTaskResponseRequestDto;
}
