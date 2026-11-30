import { CONVERSATION_ERROR_CODES } from './conversation-domain.error.constants.js';
import type { ConversationErrorCode } from './conversation-domain.error.types.js';

export class ConversationDomainErrorPolicy {
  static isConversationErrorCode(value: string): value is ConversationErrorCode {
    return CONVERSATION_ERROR_CODES.some((candidate) => candidate === value);
  }
}
