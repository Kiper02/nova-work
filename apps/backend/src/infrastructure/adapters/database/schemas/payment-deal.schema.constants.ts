export const PAYMENT_DEAL_TABLE = 'payment_deals';

export const PAYMENT_DEAL_COLUMNS = {
  id: 'uuid',
  userId: 'uuid',
  nominalAccountId: 'varchar(128)',
  amountMinor: 'bigint',
  currency: 'char(3)',
  platformFeeMinor: 'bigint',
  netPayoutMinor: 'bigint',
  status: 'varchar(16)',
  taskId: 'uuid',
  proposalId: 'uuid',
  customerId: 'uuid',
  performerId: 'uuid',
  beneficiaryId: 'uuid',
  heldAt: 'timestamptz',
  releasedAt: 'timestamptz',
  failureReason: 'varchar(500)',
  createdAt: 'timestamptz',
  updatedAt: 'timestamptz',
} as const;
