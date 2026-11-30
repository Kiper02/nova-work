import type { ConversationTargetType } from '@shared/constants/index.js';

export interface ConversationMessageOrmRow {
  readonly id: string;
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
  readonly authorId: string;
  readonly body: string;
  readonly createdAt: string;
}
