export const PAYMENT_OPERATION_TABLE = 'payment_operations';

export const PAYMENT_OPERATION_COLUMNS = {
  operationKey: 'varchar(128)',
  dealId: 'uuid',
  type: 'varchar(16)',
  payloadHash: 'char(64)',
  resultJson: 'jsonb',
  createdAt: 'timestamptz',
} as const;
