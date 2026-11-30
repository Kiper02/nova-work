export const CREATE_TASK_STATUS_EVENTS_STATEMENTS = [
  `CREATE TABLE task_status_events (
         id UUID PRIMARY KEY,
         task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
         from_status VARCHAR(24),
         to_status VARCHAR(24) NOT NULL,
         actor_id UUID NOT NULL REFERENCES users(id),
         reason VARCHAR(500),
         occurred_at TIMESTAMPTZ NOT NULL
       )`,
  'CREATE INDEX idx_task_status_events_task_occurred ON task_status_events (task_id, occurred_at)',
] as const;

export const DROP_TASK_STATUS_EVENTS_STATEMENTS = [
  'DROP TABLE IF EXISTS task_status_events',
] as const;
