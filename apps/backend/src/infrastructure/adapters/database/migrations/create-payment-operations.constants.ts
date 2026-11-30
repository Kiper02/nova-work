export const CREATE_PAYMENT_OPERATIONS_STATEMENTS = [
  `CREATE TABLE payment_operations (
        operation_key VARCHAR(128) NOT NULL,
        deal_id UUID NOT NULL REFERENCES payment_deals(id),
        type VARCHAR(16) NOT NULL,
        payload_hash CHAR(64) NOT NULL,
        result_json JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL,
        PRIMARY KEY (deal_id, operation_key)
      )`,
  'CREATE INDEX idx_payment_operations_deal_type ON payment_operations (deal_id, type)',
] as const;

export const DROP_PAYMENT_OPERATIONS_STATEMENTS = [
  'DROP TABLE IF EXISTS payment_operations',
] as const;
