import type { GatewayOperationResult } from '../../../../core/domain/Payment/entities/payment-operation.entity.types.js';
import {
  PAYMENT_OPERATION_COLUMNS,
  PAYMENT_OPERATION_TABLE,
} from './payment-operation.schema.constants.js';
import type { PaymentOperationOrmRow } from './payment-operation.schema.types.js';

export type { PaymentOperationOrmRow } from './payment-operation.schema.types.js';
export {
  PAYMENT_OPERATION_TABLE,
  PAYMENT_OPERATION_COLUMNS,
} from './payment-operation.schema.constants.js';

export class PaymentOperationSchema {
  static readonly tableName = PAYMENT_OPERATION_TABLE;
  static readonly columns = PAYMENT_OPERATION_COLUMNS;
  static readonly uniqueConstraints = ['uq_payment_operations_deal_operation_key'];
  static readonly indexes = ['idx_payment_operations_deal_type'];

  readonly row: PaymentOperationOrmRow;

  constructor(row: PaymentOperationOrmRow) {
    this.row = row;
  }
}

export function operationRowKey(
  row: Pick<PaymentOperationOrmRow, 'dealId' | 'operationKey'>,
): string {
  return `${row.dealId}:${row.operationKey}`;
}

export function parseOperationResult(json: string): GatewayOperationResult {
  const parsed: unknown = JSON.parse(json);
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    typeof Reflect.get(parsed, 'reference') !== 'string' ||
    typeof Reflect.get(parsed, 'status') !== 'string' ||
    typeof Reflect.get(parsed, 'occurredAt') !== 'string'
  ) {
    throw new Error('Invalid payment operation result row');
  }
  return {
    reference: Reflect.get(parsed, 'reference') as string,
    status: Reflect.get(parsed, 'status') as string,
    occurredAt: Reflect.get(parsed, 'occurredAt') as string,
  };
}
