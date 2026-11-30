import type { DealSplit } from '../../domain/Payment/entities/deal-split.entity.js';
import type { PaymentDeal } from '../../domain/Payment/entities/payment-deal.entity.js';

export interface DealStatusView {
  readonly deal: PaymentDeal;
  readonly splits: readonly DealSplit[];
}

export interface GetDealStatusCommand {
  readonly userId: string;
  readonly dealId: string;
}
