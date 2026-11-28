import type { PaymentOperation } from '../../../Core/Domain/PaymentDeal/Entities/PaymentOperation.js';
import {
  operationRowKey,
  parseOperationResult,
  type PaymentOperationOrmRow,
} from '../Entities/Payment/PaymentOperationSchema.js';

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
  return {
    operationKey: row.operationKey,
    dealId: row.dealId,
    type: row.type,
    payloadHash: row.payloadHash,
    result: parseOperationResult(row.resultJson),
    createdAt: row.createdAt,
  };
}

export { operationRowKey };
