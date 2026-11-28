export class CreatePaymentDealsMigration {
  readonly name = '20261128120500-create-payment-deals';

  up(): readonly string[] {
    return [
      `CREATE TABLE payment_deals (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL,
        nominal_account_id VARCHAR(128) NOT NULL,
        amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
        currency CHAR(3) NOT NULL,
        platform_fee_minor BIGINT NOT NULL CHECK (platform_fee_minor >= 0),
        net_payout_minor BIGINT NOT NULL CHECK (net_payout_minor > 0),
        status VARCHAR(16) NOT NULL DEFAULT 'CREATED',
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      )`,
      'CREATE INDEX idx_payment_deals_user_id_status ON payment_deals (user_id, status)',
    ];
  }

  down(): readonly string[] {
    return ['DROP TABLE IF EXISTS payment_deals'];
  }
}
