export class CreateDealSplitsMigration {
  readonly name = '20261128120600-create-deal-splits';

  up(): readonly string[] {
    return [
      `CREATE TABLE deal_splits (
        id UUID PRIMARY KEY,
        deal_id UUID NOT NULL REFERENCES payment_deals(id),
        beneficiary_id UUID NOT NULL REFERENCES beneficiaries(id),
        amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
        status VARCHAR(16) NOT NULL DEFAULT 'PENDING'
      )`,
      'CREATE INDEX idx_deal_splits_deal_id ON deal_splits (deal_id)',
    ];
  }

  down(): readonly string[] {
    return ['DROP TABLE IF EXISTS deal_splits'];
  }
}
