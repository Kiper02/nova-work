import type { PostMessageRequestDto } from '@shared/dto/conversation.js';

export interface SendTaskMessageCommand {
  readonly taskId: string;
  readonly authorId: string;
  readonly input: PostMessageRequestDto;
  readonly correlationId: string;
}
