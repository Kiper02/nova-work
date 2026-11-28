import type { DealStatus } from '../../../../Core/Domain/PaymentDeal/Enums/PaymentStatus.js';

export interface PaymentDealOrmRow {
  readonly id: string;
  readonly userId: string;
  readonly nominalAccountId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly netPayoutMinor: number;
  readonly status: DealStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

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
  createdAt: 'timestamptz',
  updatedAt: 'timestamptz',
} as const;

export class PaymentDealSchema {
  static readonly tableName = PAYMENT_DEAL_TABLE;
  static readonly columns = PAYMENT_DEAL_COLUMNS;
  static readonly indexes = ['idx_payment_deals_user_id_status'];

  readonly row: PaymentDealOrmRow;

  constructor(row: PaymentDealOrmRow) {
    this.row = row;
  }
}
