import type { ConversationTargetType } from '@shared/constants/index.js';

export interface ConversationMessageInput {
  readonly id: string;
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
  readonly authorId: string;
  readonly body: string;
  readonly createdAt: string;
}

export interface CreateConversationMessageInput {
  readonly id: string;
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
  readonly authorId: string;
  readonly body: string;
  readonly now: string;
}
