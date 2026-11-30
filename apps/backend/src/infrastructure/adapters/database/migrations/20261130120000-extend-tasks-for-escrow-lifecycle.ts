import type { MigrationInterface, QueryRunner } from 'typeorm';

const STATEMENTS = [
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS review_submitted_at TIMESTAMPTZ`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS selected_proposal_id UUID`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS selected_performer_id UUID`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS escrow_deal_id UUID`,
  `ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_status_check`,
  `ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('DRAFT','OPEN','IN_PROGRESS','REVIEW','COMPLETED','IN_DEAL','CLOSED','CANCELLED'))`,
  `CREATE INDEX IF NOT EXISTS idx_tasks_selected_proposal_id ON tasks (selected_proposal_id)`,
  `CREATE INDEX IF NOT EXISTS idx_tasks_escrow_deal_id ON tasks (escrow_deal_id)`,
] as const;

const DOWN = [
  `DROP INDEX IF EXISTS idx_tasks_escrow_deal_id`,
  `DROP INDEX IF EXISTS idx_tasks_selected_proposal_id`,
  `ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_status_check`,
  `ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('DRAFT','OPEN','IN_DEAL','CLOSED','CANCELLED'))`,
  `ALTER TABLE tasks DROP COLUMN IF EXISTS escrow_deal_id`,
  `ALTER TABLE tasks DROP COLUMN IF EXISTS selected_performer_id`,
  `ALTER TABLE tasks DROP COLUMN IF EXISTS selected_proposal_id`,
  `ALTER TABLE tasks DROP COLUMN IF EXISTS cancelled_at`,
  `ALTER TABLE tasks DROP COLUMN IF EXISTS completed_at`,
  `ALTER TABLE tasks DROP COLUMN IF EXISTS review_submitted_at`,
] as const;

async function exec(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const s of statements) await queryRunner.query(s);
}

export class ExtendTasksForEscrowLifecycle20261130120000 implements MigrationInterface {
  readonly name = 'ExtendTasksForEscrowLifecycle20261130120000';
  up(queryRunner: QueryRunner): Promise<any> { const s = [...STATEMENTS]; return exec(queryRunner, s); }
  down(queryRunner: QueryRunner): Promise<any> { const s = [...DOWN]; return exec(queryRunner, s); }
}
