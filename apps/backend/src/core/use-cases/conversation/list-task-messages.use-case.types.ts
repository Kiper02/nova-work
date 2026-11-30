import type { ListMessagesQueryDto } from '@shared/dto/conversation.js';

export interface ListTaskMessagesCommand {
  readonly taskId: string;
  readonly userId: string;
  readonly query: ListMessagesQueryDto;
}
