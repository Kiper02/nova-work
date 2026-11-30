import { PaymentOperation } from '../../../../core/domain/Payment/entities/payment-operation.entity.js';
import { operationRowKey, parseOperationResult } from '../schemas/payment-operation.schema.js';
import type { PaymentOperationOrmRow } from '../schemas/payment-operation.schema.types.js';

export function paymentOperationToRow(operation: PaymentOperation): PaymentOperationOrmRow {
  return {
    operationKey: operation.operationKey,
    dealId: operation.dealId,
    type: operation.type,
    payloadHash: operation.payloadHash,
    resultJson: JSON.stringify(operation.result),
    createdAt: operation.createdAt,
  };
}

export function paymentOperationFromRow(row: PaymentOperationOrmRow): PaymentOperation {
  return new PaymentOperation({
    operationKey: row.operationKey,
    dealId: row.dealId,
    type: row.type,
    payloadHash: row.payloadHash,
    result: parseOperationResult(row.resultJson),
    createdAt: row.createdAt,
  });
}

export { operationRowKey };
