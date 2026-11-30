import type { ConversationTargetType } from '@shared/constants/index.js';
import type { ConversationMessageInput } from './conversation-message.entity.types.js';

export type {
  ConversationMessageInput,
  CreateConversationMessageInput,
} from './conversation-message.entity.types.js';

export class ConversationMessage {
  readonly id: string;
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
  readonly authorId: string;
  readonly body: string;
  readonly createdAt: string;

  constructor(input: ConversationMessageInput) {
    this.id = input.id;
    this.targetType = input.targetType;
    this.targetId = input.targetId;
    this.authorId = input.authorId;
    this.body = input.body;
    this.createdAt = input.createdAt;
  }

  toRecord(): ConversationMessageInput {
    return {
      id: this.id,
      targetType: this.targetType,
      targetId: this.targetId,
      authorId: this.authorId,
      body: this.body,
      createdAt: this.createdAt,
    };
  }
}
