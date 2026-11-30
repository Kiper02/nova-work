import { PAYMENT_DEAL_COLUMNS, PAYMENT_DEAL_TABLE } from './payment-deal.schema.constants.js';
import type { PaymentDealOrmRow } from './payment-deal.schema.types.js';

export type { PaymentDealOrmRow } from './payment-deal.schema.types.js';
export { PAYMENT_DEAL_TABLE, PAYMENT_DEAL_COLUMNS } from './payment-deal.schema.constants.js';

export class PaymentDealSchema {
  static readonly tableName = PAYMENT_DEAL_TABLE;
  static readonly columns = PAYMENT_DEAL_COLUMNS;
  static readonly indexes = ['idx_payment_deals_user_id_status'];

  readonly row: PaymentDealOrmRow;

  constructor(row: PaymentDealOrmRow) {
    this.row = row;
  }
}
