import type { ConversationErrorCode } from './conversation-domain.error.types.js';

export const CONVERSATION_ERROR_CODES: readonly ConversationErrorCode[] = [
  'MESSAGES.INVALID_CONTENT',
  'MESSAGES.FORBIDDEN',
  'MESSAGES.CONVERSATION_READ_ONLY',
];
