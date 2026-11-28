import type { UnitOfWorkContext } from './UnitOfWorkPort.js';
import type { DealSplit } from '../Domain/PaymentDeal/Entities/DealSplit.js';
import type { PaymentDeal } from '../Domain/PaymentDeal/Entities/PaymentDeal.js';
import type { PaymentOperation } from '../Domain/PaymentDeal/Entities/PaymentOperation.js';

export interface IPaymentRepositoryPort {
  saveDeal(context: UnitOfWorkContext, deal: PaymentDeal): Promise<PaymentDeal>;
  findDealById(id: string): Promise<PaymentDeal | null>;
  listDealsByUser(userId: string): Promise<readonly PaymentDeal[]>;
  saveSplit(context: UnitOfWorkContext, split: DealSplit): Promise<DealSplit>;
  listSplitsByDeal(dealId: string): Promise<readonly DealSplit[]>;
  saveOperation(context: UnitOfWorkContext, operation: PaymentOperation): Promise<PaymentOperation>;
  findOperation(dealId: string, operationKey: string): Promise<PaymentOperation | null>;
  listOperationsByDeal(dealId: string): Promise<readonly PaymentOperation[]>;
}
