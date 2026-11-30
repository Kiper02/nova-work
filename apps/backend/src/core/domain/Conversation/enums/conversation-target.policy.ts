import { CONVERSATION_TARGET_VALUES } from './conversation-target.constants.js';

export class ConversationTargetPolicy {
  static isTargetType(value: unknown): value is (typeof CONVERSATION_TARGET_VALUES)[number] {
    return typeof value === 'string' && CONVERSATION_TARGET_VALUES.includes(value as never);
  }
}
