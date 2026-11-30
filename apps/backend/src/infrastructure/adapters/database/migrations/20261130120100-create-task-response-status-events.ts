import type { MigrationInterface, QueryRunner } from 'typeorm';

const STATEMENTS = [
  `ALTER TABLE task_responses ADD COLUMN IF NOT EXISTS decided_at TIMESTAMPTZ`,
  `CREATE TABLE IF NOT EXISTS task_response_status_events (
    id UUID PRIMARY KEY,
    proposal_id UUID NOT NULL REFERENCES task_responses(id) ON DELETE CASCADE,
    actor_id UUID NOT NULL REFERENCES users(id),
    from_status VARCHAR(24),
    to_status VARCHAR(24) NOT NULL,
    reason VARCHAR(500),
    occurred_at TIMESTAMPTZ NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_task_response_status_events_proposal_occurred ON task_response_status_events (proposal_id, occurred_at)`,
] as const;

const DOWN = [
  'DROP INDEX IF EXISTS idx_task_response_status_events_proposal_occurred',
  'DROP TABLE IF EXISTS task_response_status_events',
  'ALTER TABLE task_responses DROP COLUMN IF EXISTS decided_at',
] as const;

async function exec(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const s of statements) await queryRunner.query(s);
}

export class CreateTaskResponseStatusEvents20261130120100 implements MigrationInterface {
  readonly name = 'CreateTaskResponseStatusEvents20261130120100';
  up(queryRunner: QueryRunner): Promise<any> { const s = [...STATEMENTS]; return exec(queryRunner, s); }
  down(queryRunner: QueryRunner): Promise<any> { const s = [...DOWN]; return exec(queryRunner, s); }
}
