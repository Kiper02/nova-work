import type { PaymentOperationType } from '../enums/payment-status.js';

export interface GatewayOperationResult {
  readonly reference: string;
  readonly status: string;
  readonly occurredAt: string;
}

export interface CreatePaymentOperationInput {
  readonly operationKey: string;
  readonly dealId: string;
  readonly type: PaymentOperationType;
  readonly payloadHash: string;
  readonly result: GatewayOperationResult;
  readonly createdAt?: string;
}
