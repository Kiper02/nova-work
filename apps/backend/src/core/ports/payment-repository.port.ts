import type { UnitOfWorkContext } from './unit-of-work.port.types.js';
import type { DealSplit } from '../domain/Payment/entities/deal-split.entity.js';
import type { PaymentDeal } from '../domain/Payment/entities/payment-deal.entity.js';
import type { PaymentOperation } from '../domain/Payment/entities/payment-operation.entity.js';

export abstract class IPaymentRepositoryPort {
  abstract saveDeal(context: UnitOfWorkContext, deal: PaymentDeal): Promise<PaymentDeal>;
  abstract findDealById(id: string): Promise<PaymentDeal | null>;
  abstract listDealsByUser(userId: string): Promise<readonly PaymentDeal[]>;
  abstract saveSplit(context: UnitOfWorkContext, split: DealSplit): Promise<DealSplit>;
  abstract listSplitsByDeal(dealId: string): Promise<readonly DealSplit[]>;
  abstract saveOperation(
    context: UnitOfWorkContext,
    operation: PaymentOperation,
  ): Promise<PaymentOperation>;
  abstract findOperation(dealId: string, operationKey: string): Promise<PaymentOperation | null>;
  abstract listOperationsByDeal(dealId: string): Promise<readonly PaymentOperation[]>;
}
