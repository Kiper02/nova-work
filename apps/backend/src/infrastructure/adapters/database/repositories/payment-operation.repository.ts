import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';
import type { PaymentOperation } from '../../../../core/domain/Payment/entities/payment-operation.entity.js';
import {
  operationRowKey,
  paymentOperationFromRow,
  paymentOperationToRow,
} from '../mappers/payment-operation.mapper.js';
import type { PaymentOperationOrmRow } from '../schemas/payment-operation.schema.types.js';
import { stageMapWrite } from '../unit-of-work/staged-write.js';

export class TypeOrmLikePaymentOperationRepository {
  private readonly rows = new Map<string, PaymentOperationOrmRow>();

  constructor(rows: readonly PaymentOperationOrmRow[] = []) {
    for (const row of rows) {
      this.rows.set(operationRowKey(row), row);
    }
  }

  async saveOperation(
    context: UnitOfWorkContext,
    operation: PaymentOperation,
  ): Promise<PaymentOperation> {
    const row = paymentOperationToRow(operation);
    stageMapWrite(context, this.rows, operationRowKey(row), row);
    return operation;
  }

  async findOperation(dealId: string, operationKey: string): Promise<PaymentOperation | null> {
    const row = this.rows.get(operationRowKey({ dealId, operationKey }));
    return row === undefined ? null : paymentOperationFromRow(row);
  }

  async listOperationsByDeal(dealId: string): Promise<readonly PaymentOperation[]> {
    return [...this.rows.values()]
      .filter((row) => row.dealId === dealId)
      .map(paymentOperationFromRow);
  }
}
