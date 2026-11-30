import {
  CONVERSATION_MESSAGE_MAX_LENGTH,
  CONVERSATION_MESSAGE_MIN_LENGTH,
} from '@shared/constants/index.js';

  import { createDomainEvent, type DomainEvent } from '../../Shared/events/domain-event.js';
  import { ConversationDomainError } from '../exceptions/conversation-domain.error.js';
  import { ConversationMessage } from './conversation-message.entity.js';

  import type { CreateConversationMessageInput } from './conversation-message.entity.types.js';

export class ConversationMessageEntityService {

  static normalizeMessageBody(value: unknown): string {
    if (typeof value !== 'string') {
      throw ConversationDomainError.invalidContent('must-be-string');
    }
    const body = value.trim();
    if (
      body.length < CONVERSATION_MESSAGE_MIN_LENGTH ||
      body.length > CONVERSATION_MESSAGE_MAX_LENGTH
    ) {
      throw ConversationDomainError.invalidContent('invalid-length');
    }
    return body;
  }

  static createConversationMessage(

    input: CreateConversationMessageInput,
  ): ConversationMessage {
    return new ConversationMessage({
      id: input.id,
      targetType: input.targetType,
      targetId: input.targetId,
      authorId: input.authorId,
      body: ConversationMessageEntityService.normalizeMessageBody(input.body),
      createdAt: input.now,
    });
  }

  static conversationMessagePostedEvent(

    messageId: string,
    targetType: string,
    targetId: string,
    authorId: string,
    correlationId: string,
    occurredAt: string,
  ): DomainEvent {
    return createDomainEvent({
      eventType: 'conversation.message.posted',
      aggregateId: messageId,
      correlationId,
      occurredAt,
      payload: { messageId, targetType, targetId, authorId },
    });
  }
}
