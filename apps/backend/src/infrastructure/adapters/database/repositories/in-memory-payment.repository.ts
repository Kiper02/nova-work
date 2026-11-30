import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';
import type { DealSplit } from '../../../../core/domain/Payment/entities/deal-split.entity.js';
import type { PaymentDeal } from '../../../../core/domain/Payment/entities/payment-deal.entity.js';
import type { PaymentOperation } from '../../../../core/domain/Payment/entities/payment-operation.entity.js';
import type { IPaymentRepositoryPort } from '../../../../core/ports/payment-repository.port.js';
import { TypeOrmLikeDealSplitRepository } from './deal-split.repository.js';
import { TypeOrmLikePaymentDealRepository } from './payment-deal.repository.js';
import { TypeOrmLikePaymentOperationRepository } from './payment-operation.repository.js';
import type { PaymentRepositorySeed } from './in-memory-payment.repository.types.js';

export class InMemoryPaymentRepository implements IPaymentRepositoryPort {
  private readonly deals: TypeOrmLikePaymentDealRepository;
  private readonly splits: TypeOrmLikeDealSplitRepository;
  private readonly operations: TypeOrmLikePaymentOperationRepository;

  constructor(seed: PaymentRepositorySeed = {}) {
    this.deals = new TypeOrmLikePaymentDealRepository(seed.deals ?? []);
    this.splits = new TypeOrmLikeDealSplitRepository(seed.splits ?? []);
    this.operations = new TypeOrmLikePaymentOperationRepository(seed.operations ?? []);
  }

  saveDeal(context: UnitOfWorkContext, deal: PaymentDeal): Promise<PaymentDeal> {
    return this.deals.saveDeal(context, deal);
  }

  findDealById(id: string): Promise<PaymentDeal | null> {
    return this.deals.findDealById(id);
  }

  listDealsByUser(userId: string): Promise<readonly PaymentDeal[]> {
    return this.deals.listDealsByUser(userId);
  }

  saveSplit(context: UnitOfWorkContext, split: DealSplit): Promise<DealSplit> {
    return this.splits.saveSplit(context, split);
  }

  listSplitsByDeal(dealId: string): Promise<readonly DealSplit[]> {
    return this.splits.listSplitsByDeal(dealId);
  }

  saveOperation(
    context: UnitOfWorkContext,
    operation: PaymentOperation,
  ): Promise<PaymentOperation> {
    return this.operations.saveOperation(context, operation);
  }

  findOperation(dealId: string, operationKey: string): Promise<PaymentOperation | null> {
    return this.operations.findOperation(dealId, operationKey);
  }

  listOperationsByDeal(dealId: string): Promise<readonly PaymentOperation[]> {
    return this.operations.listOperationsByDeal(dealId);
  }
}
