export const CREATE_CONVERSATION_MESSAGES_STATEMENTS = [
  `CREATE TABLE conversation_messages (
         id UUID PRIMARY KEY,
         target_type VARCHAR(16) NOT NULL,
         target_id UUID NOT NULL,
         author_id UUID NOT NULL REFERENCES users(id),
         body VARCHAR(2000) NOT NULL,
         created_at TIMESTAMPTZ NOT NULL
       )`,
  `CREATE INDEX idx_conversation_messages_target_created
         ON conversation_messages (target_type, target_id, created_at)`,
] as const;

export const DROP_CONVERSATION_MESSAGES_STATEMENTS = [
  'DROP TABLE IF EXISTS conversation_messages',
] as const;
