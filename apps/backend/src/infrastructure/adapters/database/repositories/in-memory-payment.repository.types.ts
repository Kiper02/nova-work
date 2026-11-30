import type { PaymentDealOrmRow } from '../schemas/payment-deal.schema.types.js';
import type { DealSplitOrmRow } from '../schemas/deal-split.schema.types.js';
import type { PaymentOperationOrmRow } from '../schemas/payment-operation.schema.types.js';

export interface PaymentRepositorySeed {
  readonly deals?: readonly PaymentDealOrmRow[];
  readonly splits?: readonly DealSplitOrmRow[];
  readonly operations?: readonly PaymentOperationOrmRow[];
}
