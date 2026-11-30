import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';
import type { PaymentDeal } from '../../../../core/domain/Payment/entities/payment-deal.entity.js';
import type { IPaymentRepositoryPort } from '../../../../core/ports/payment-repository.port.js';
import { stageMapWrite } from '../unit-of-work/staged-write.js';
import { paymentDealFromRow, paymentDealToRow } from '../mappers/payment-deal.mapper.js';
import type { PaymentDealOrmRow } from '../schemas/payment-deal.schema.types.js';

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
