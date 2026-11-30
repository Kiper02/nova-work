import { PaymentApplicationError } from '../../domain/Payment/exceptions/payment-application.error.js';
import type { IPaymentRepositoryPort } from '../../ports/payment-repository.port.js';
import type { DealStatusView, GetDealStatusCommand } from './get-deal.use-case.types.js';

export type { DealStatusView, GetDealStatusCommand } from './get-deal.use-case.types.js';

export class GetDealStatusUseCase {
  constructor(private readonly repository: IPaymentRepositoryPort) {}

  async execute(command: GetDealStatusCommand): Promise<DealStatusView> {
    const deal = await this.repository.findDealById(command.dealId);
    if (deal === null || deal.userId !== command.userId) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', { field: 'dealId' });
    }
    const splits = await this.repository.listSplitsByDeal(command.dealId);
    return { deal, splits };
  }
}
