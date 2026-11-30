import type { ConversationTargetType } from '@shared/constants/index.js';
import type { ConversationMessageDto } from '@shared/dto/conversation.js';
import type { ListMessagesQueryDto } from '@shared/dto/conversation.js';

export type ConversationMessageRecord = ConversationMessageDto;

export type ListMessagesQuery = Omit<ListMessagesQueryDto, 'page' | 'limit'> & {
  readonly page: number;
  readonly limit: number;
};

export type ConversationTarget = {
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
};
