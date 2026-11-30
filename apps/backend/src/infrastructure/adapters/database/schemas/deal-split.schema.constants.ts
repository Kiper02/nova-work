export const DEAL_SPLIT_TABLE = 'deal_splits';

export const DEAL_SPLIT_COLUMNS = {
  id: 'uuid',
  dealId: 'uuid',
  beneficiaryId: 'uuid',
  amountMinor: 'bigint',
  status: 'varchar(16)',
} as const;
