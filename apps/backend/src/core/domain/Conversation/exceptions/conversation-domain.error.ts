import type { ConversationTargetType } from '@shared/constants/index.js';
import { DomainError } from '../../Shared/exceptions/domain-error.js';
import type { ErrorContext } from '../../Shared/exceptions/error-code.js';
import type { ConversationErrorCode } from './conversation-domain.error.types.js';

export class ConversationDomainError extends DomainError {
  constructor(code: ConversationErrorCode, context: ErrorContext = {}) {
    super(code, context);
  }

  static invalidContent(reason: string): ConversationDomainError {
    return new ConversationDomainError('MESSAGES.INVALID_CONTENT', {
      field: 'message',
      reason,
    });
  }

  static forbidden(targetType: ConversationTargetType, targetId: string): ConversationDomainError {
    return new ConversationDomainError('MESSAGES.FORBIDDEN', {
      field: 'userId',
      targetType,
      targetId,
    });
  }

  static conversationReadOnly(agreementId: string): ConversationDomainError {
    return new ConversationDomainError('MESSAGES.CONVERSATION_READ_ONLY', {
      field: 'status',
      agreementId,
    });
  }
}
