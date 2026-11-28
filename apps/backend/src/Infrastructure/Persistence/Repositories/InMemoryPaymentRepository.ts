import type { UnitOfWorkContext } from '../../../Core/Ports/UnitOfWorkPort.js';
import type { DealSplit } from '../../../Core/Domain/PaymentDeal/Entities/DealSplit.js';
import type { PaymentDeal } from '../../../Core/Domain/PaymentDeal/Entities/PaymentDeal.js';
import type { PaymentOperation } from '../../../Core/Domain/PaymentDeal/Entities/PaymentOperation.js';
import type { IPaymentRepositoryPort } from '../../../Core/Ports/PaymentRepositoryPort.js';
import { TypeOrmLikeDealSplitRepository } from './DealSplitRepository.js';
import type { PaymentDealOrmRow } from '../Entities/Payment/PaymentDealSchema.js';
import type { DealSplitOrmRow } from '../Entities/Payment/DealSplitSchema.js';
import type { PaymentOperationOrmRow } from '../Entities/Payment/PaymentOperationSchema.js';
import { TypeOrmLikePaymentDealRepository } from './PaymentDealRepository.js';
import { TypeOrmLikePaymentOperationRepository } from './PaymentOperationRepository.js';

export interface PaymentRepositorySeed {
  readonly deals?: readonly PaymentDealOrmRow[];
  readonly splits?: readonly DealSplitOrmRow[];
  readonly operations?: readonly PaymentOperationOrmRow[];
}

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
