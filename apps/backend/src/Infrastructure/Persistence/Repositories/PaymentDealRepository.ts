import type { UnitOfWorkContext } from '../../../Core/Ports/UnitOfWorkPort.js';
import type { PaymentDeal } from '../../../Core/Domain/PaymentDeal/Entities/PaymentDeal.js';
import type { IPaymentRepositoryPort } from '../../../Core/Ports/PaymentRepositoryPort.js';
import type { DealSplit } from '../../../Core/Domain/PaymentDeal/Entities/DealSplit.js';
import type { PaymentOperation } from '../../../Core/Domain/PaymentDeal/Entities/PaymentOperation.js';
import { stageMapWrite } from '../UnitOfWork/StagedWrite.js';
import { paymentDealFromRow, paymentDealToRow } from '../Mappers/PaymentDealMapper.js';
import type { PaymentDealOrmRow } from '../Entities/Payment/PaymentDealSchema.js';

export class TypeOrmLikePaymentDealRepository implements Pick<
  IPaymentRepositoryPort,
  'saveDeal' | 'findDealById' | 'listDealsByUser'
> {
  private readonly rows = new Map<string, PaymentDealOrmRow>();

  constructor(rows: readonly PaymentDealOrmRow[] = []) {
    for (const row of rows) {
      this.rows.set(row.id, row);
    }
  }

  async saveDeal(context: UnitOfWorkContext, deal: PaymentDeal): Promise<PaymentDeal> {
    stageMapWrite(context, this.rows, deal.id, paymentDealToRow(deal));
    return deal;
  }

  async findDealById(id: string): Promise<PaymentDeal | null> {
    const row = this.rows.get(id);
    return row === undefined ? null : paymentDealFromRow(row);
  }

  async listDealsByUser(userId: string): Promise<readonly PaymentDeal[]> {
    return [...this.rows.values()].filter((row) => row.userId === userId).map(paymentDealFromRow);
  }
}

export interface SplitWritePort {
  saveSplit(context: UnitOfWorkContext, split: DealSplit): Promise<DealSplit>;
}

export interface OperationWritePort {
  saveOperation(context: UnitOfWorkContext, operation: PaymentOperation): Promise<PaymentOperation>;
}
