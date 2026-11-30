export const CREATE_TASKS_STATEMENTS = [
  `CREATE TABLE tasks (
         id UUID PRIMARY KEY,
         owner_id UUID NOT NULL REFERENCES users(id),
         title VARCHAR(120) NOT NULL,
         description VARCHAR(5000) NOT NULL,
         category VARCHAR(16) NOT NULL,
         budget_minor BIGINT NOT NULL CHECK (budget_minor > 0),
         currency CHAR(3) NOT NULL,
         deadline_at TIMESTAMPTZ NOT NULL,
         status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
         published_at TIMESTAMPTZ,
         created_at TIMESTAMPTZ NOT NULL,
         updated_at TIMESTAMPTZ NOT NULL
       )`,
  'CREATE INDEX idx_tasks_owner_status ON tasks (owner_id, status)',
  'CREATE INDEX idx_tasks_status_category_deadline ON tasks (status, category, deadline_at)',
] as const;

export const DROP_TASKS_STATEMENTS = ['DROP TABLE IF EXISTS tasks'] as const;
