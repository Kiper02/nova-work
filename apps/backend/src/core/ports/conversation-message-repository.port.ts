import type { UnitOfWorkContext } from './unit-of-work.port.types.js';
import type {
  ConversationMessageRecord,
  ConversationTarget,
  ListMessagesQuery,
} from './conversation-message-repository.port.types.js';

export abstract class IConversationMessageRepositoryPort {
  abstract saveMessage(
    context: UnitOfWorkContext,
    message: ConversationMessageRecord,
  ): Promise<ConversationMessageRecord>;
  abstract findMessageById(id: string): Promise<ConversationMessageRecord | null>;
  abstract listMessagesByTarget(
    target: ConversationTarget,
    query: ListMessagesQuery,
  ): Promise<readonly ConversationMessageRecord[]>;
  abstract countMessagesByTarget(target: ConversationTarget): Promise<number>;
}
