export const CREATE_AGREEMENT_STATUS_EVENTS_STATEMENTS = [
  `CREATE TABLE agreement_status_events (
         id UUID PRIMARY KEY,
         agreement_id UUID NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
         from_status VARCHAR(24),
         to_status VARCHAR(24) NOT NULL,
         actor_id UUID NOT NULL REFERENCES users(id),
         reason VARCHAR(500),
         occurred_at TIMESTAMPTZ NOT NULL
       )`,
  `CREATE INDEX idx_agreement_status_events_agreement_occurred
         ON agreement_status_events (agreement_id, occurred_at)`,
] as const;

export const DROP_AGREEMENT_STATUS_EVENTS_STATEMENTS = [
  'DROP TABLE IF EXISTS agreement_status_events',
] as const;
