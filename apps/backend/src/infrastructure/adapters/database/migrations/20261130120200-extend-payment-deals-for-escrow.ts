import type { MigrationInterface, QueryRunner } from 'typeorm';

const STATEMENTS = [
  `ALTER TABLE payment_deals ADD COLUMN IF NOT EXISTS task_id UUID`,
  `ALTER TABLE payment_deals ADD COLUMN IF NOT EXISTS proposal_id UUID`,
  `ALTER TABLE payment_deals ADD COLUMN IF NOT EXISTS customer_id UUID`,
  `ALTER TABLE payment_deals ADD COLUMN IF NOT EXISTS performer_id UUID`,
  `ALTER TABLE payment_deals ADD COLUMN IF NOT EXISTS beneficiary_id UUID`,
  `ALTER TABLE payment_deals ADD COLUMN IF NOT EXISTS held_at TIMESTAMPTZ`,
  `ALTER TABLE payment_deals ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ`,
  `ALTER TABLE payment_deals ADD COLUMN IF NOT EXISTS failure_reason VARCHAR(500)`,
  `CREATE INDEX IF NOT EXISTS idx_payment_deals_task_id ON payment_deals (task_id)`,
  `CREATE INDEX IF NOT EXISTS idx_payment_deals_proposal_id ON payment_deals (proposal_id)`,
  `CREATE TABLE IF NOT EXISTS payment_deal_status_events (
    id UUID PRIMARY KEY,
    deal_id UUID NOT NULL REFERENCES payment_deals(id) ON DELETE CASCADE,
    actor_id UUID,
    from_status VARCHAR(24),
    to_status VARCHAR(24) NOT NULL,
    reason VARCHAR(500),
    occurred_at TIMESTAMPTZ NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_payment_deal_status_events_deal_occurred ON payment_deal_status_events (deal_id, occurred_at)`,
] as const;

const DOWN = [
  'DROP INDEX IF EXISTS idx_payment_deal_status_events_deal_occurred',
  'DROP TABLE IF EXISTS payment_deal_status_events',
  'DROP INDEX IF EXISTS idx_payment_deals_proposal_id',
  'DROP INDEX IF EXISTS idx_payment_deals_task_id',
  `ALTER TABLE payment_deals DROP COLUMN IF EXISTS failure_reason`,
  `ALTER TABLE payment_deals DROP COLUMN IF EXISTS released_at`,
  `ALTER TABLE payment_deals DROP COLUMN IF EXISTS held_at`,
  `ALTER TABLE payment_deals DROP COLUMN IF EXISTS beneficiary_id`,
  `ALTER TABLE payment_deals DROP COLUMN IF EXISTS performer_id`,
  `ALTER TABLE payment_deals DROP COLUMN IF EXISTS customer_id`,
  `ALTER TABLE payment_deals DROP COLUMN IF EXISTS proposal_id`,
  `ALTER TABLE payment_deals DROP COLUMN IF EXISTS task_id`,
] as const;

async function exec(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const s of statements) await queryRunner.query(s);
}

export class ExtendPaymentDealsForEscrow20261130120200 implements MigrationInterface {
  readonly name = 'ExtendPaymentDealsForEscrow20261130120200';
  up(queryRunner: QueryRunner): Promise<any> { const s = [...STATEMENTS]; return exec(queryRunner, s); }
  down(queryRunner: QueryRunner): Promise<any> { const s = [...DOWN]; return exec(queryRunner, s); }
}
