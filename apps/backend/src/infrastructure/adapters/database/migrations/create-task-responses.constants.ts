export const CREATE_TASK_RESPONSES_STATEMENTS = [
  `CREATE TABLE task_responses (
         id UUID PRIMARY KEY,
         task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
         performer_id UUID NOT NULL REFERENCES users(id),
         proposed_price_minor BIGINT NOT NULL CHECK (proposed_price_minor > 0),
         proposed_completion_at TIMESTAMPTZ NOT NULL,
         message VARCHAR(2000) NOT NULL,
         status VARCHAR(16) NOT NULL DEFAULT 'SUBMITTED',
         submitted_at TIMESTAMPTZ NOT NULL,
         updated_at TIMESTAMPTZ NOT NULL,
         CONSTRAINT uq_task_responses_task_performer UNIQUE (task_id, performer_id)
       )`,
  'CREATE INDEX idx_task_responses_task_status ON task_responses (task_id, status)',
  'CREATE INDEX idx_task_responses_performer_status ON task_responses (performer_id, status)',
] as const;

export const DROP_TASK_RESPONSES_STATEMENTS = ['DROP TABLE IF EXISTS task_responses'] as const;
