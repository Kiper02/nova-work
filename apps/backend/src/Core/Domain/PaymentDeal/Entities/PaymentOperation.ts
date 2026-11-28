import type { PaymentOperationType } from '../Enums/PaymentStatus.js';

export interface GatewayOperationResult {
  readonly reference: string;
  readonly status: string;
  readonly occurredAt: string;
}

export interface PaymentOperation {
  readonly operationKey: string;
  readonly dealId: string;
  readonly type: PaymentOperationType;
  readonly payloadHash: string;
  readonly result: GatewayOperationResult;
  readonly createdAt: string;
}

export interface CreatePaymentOperationInput {
  readonly operationKey: string;
  readonly dealId: string;
  readonly type: PaymentOperationType;
  readonly payloadHash: string;
  readonly result: GatewayOperationResult;
  readonly createdAt?: string;
}

export function createPaymentOperation(input: CreatePaymentOperationInput): PaymentOperation {
  return {
    operationKey: input.operationKey,
    dealId: input.dealId,
    type: input.type,
    payloadHash: input.payloadHash,
    result: input.result,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}
