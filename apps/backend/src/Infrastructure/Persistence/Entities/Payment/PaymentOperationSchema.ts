import type { GatewayOperationResult } from '../../../../Core/Domain/PaymentDeal/Entities/PaymentOperation.js';
import type { PaymentOperationType } from '../../../../Core/Domain/PaymentDeal/Enums/PaymentStatus.js';

export interface PaymentOperationOrmRow {
  readonly operationKey: string;
  readonly dealId: string;
  readonly type: PaymentOperationType;
  readonly payloadHash: string;
  readonly resultJson: string;
  readonly createdAt: string;
}

export const PAYMENT_OPERATION_TABLE = 'payment_operations';

export const PAYMENT_OPERATION_COLUMNS = {
  operationKey: 'varchar(128)',
  dealId: 'uuid',
  type: 'varchar(16)',
  payloadHash: 'char(64)',
  resultJson: 'jsonb',
  createdAt: 'timestamptz',
} as const;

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
