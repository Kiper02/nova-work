import type { ErrorCode } from '../../Shared/exceptions/error-code.js';

export type ConversationErrorCode = Extract<ErrorCode, `MESSAGES.${string}`>;
