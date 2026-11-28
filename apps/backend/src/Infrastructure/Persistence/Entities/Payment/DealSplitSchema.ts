import type { DealSplitStatus } from '../../../../Core/Domain/PaymentDeal/Enums/PaymentStatus.js';

export interface DealSplitOrmRow {
  readonly id: string;
  readonly dealId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly status: DealSplitStatus;
}

export const DEAL_SPLIT_TABLE = 'deal_splits';

export const DEAL_SPLIT_COLUMNS = {
  id: 'uuid',
  dealId: 'uuid',
  beneficiaryId: 'uuid',
  amountMinor: 'bigint',
  status: 'varchar(16)',
} as const;

export class DealSplitSchema {
  static readonly tableName = DEAL_SPLIT_TABLE;
  static readonly columns = DEAL_SPLIT_COLUMNS;
  static readonly indexes = ['idx_deal_splits_deal_id'];

  readonly row: DealSplitOrmRow;

  constructor(row: DealSplitOrmRow) {
    this.row = row;
  }
}
