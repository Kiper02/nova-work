import type { DealSplit } from '../../Domain/PaymentDeal/Entities/DealSplit.js';
import type { PaymentDeal } from '../../Domain/PaymentDeal/Entities/PaymentDeal.js';
import { PaymentApplicationError } from '../../Domain/PaymentDeal/Exceptions/PaymentError.js';
import type { IPaymentRepositoryPort } from '../../Ports/PaymentRepositoryPort.js';

export interface DealStatusView {
  readonly deal: PaymentDeal;
  readonly splits: readonly DealSplit[];
}

export class GetDealStatusUseCase {
  constructor(private readonly repository: IPaymentRepositoryPort) {}

  async execute(userId: string, dealId: string): Promise<DealStatusView> {
    const deal = await this.repository.findDealById(dealId);
    if (deal === null || deal.userId !== userId) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', { field: 'dealId' });
    }
    const splits = await this.repository.listSplitsByDeal(dealId);
    return { deal, splits };
  }
}
