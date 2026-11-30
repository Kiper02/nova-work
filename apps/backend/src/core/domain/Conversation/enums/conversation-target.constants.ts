import { CONVERSATION_TARGET_TYPES, type ConversationTargetType } from '@shared/constants/index.js';

export const ConversationTargetTypes = {
  TASK: 'TASK',
  AGREEMENT: 'AGREEMENT',
} as const satisfies Record<ConversationTargetType, ConversationTargetType>;

export const CONVERSATION_TARGET_VALUES = CONVERSATION_TARGET_TYPES;
