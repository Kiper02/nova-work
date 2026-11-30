export const CONVERSATION_MESSAGE_TABLE = 'conversation_messages';

export const CONVERSATION_MESSAGE_COLUMN_NAMES = {
  id: 'id',
  targetType: 'target_type',
  targetId: 'target_id',
  authorId: 'author_id',
  body: 'body',
  createdAt: 'created_at',
} as const;

export const CONVERSATION_MESSAGE_COLUMNS = {
  id: 'uuid',
  targetType: 'varchar(16)',
  targetId: 'uuid',
  authorId: 'uuid',
  body: 'varchar(2000)',
  createdAt: 'timestamptz',
} as const;

export const CONVERSATION_MESSAGE_INDEXES = ['idx_conversation_messages_target_created'] as const;
