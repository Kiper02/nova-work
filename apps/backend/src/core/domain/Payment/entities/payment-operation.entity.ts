import type { GatewayOperationResult } from './payment-operation.entity.types.js';
import type { PaymentOperationType } from '../enums/payment-status.js';

export type {
  GatewayOperationResult,
  CreatePaymentOperationInput,
} from './payment-operation.entity.types.js';
export { PaymentOperationEntityService } from './payment-operation.entity.service.js';

export class PaymentOperation {
  readonly operationKey: string;
  readonly dealId: string;
  readonly type: PaymentOperationType;
  readonly payloadHash: string;
  readonly result: GatewayOperationResult;
  readonly createdAt: string;

  constructor(input: {
    readonly operationKey: string;
    readonly dealId: string;
    readonly type: PaymentOperationType;
    readonly payloadHash: string;
    readonly result: GatewayOperationResult;
    readonly createdAt?: string;
  }) {
    this.operationKey = input.operationKey;
    this.dealId = input.dealId;
    this.type = input.type;
    this.payloadHash = input.payloadHash;
    this.result = input.result;
    this.createdAt = input.createdAt ?? new Date().toISOString();
  }

  matches(dealId: string, operationKey: string): boolean {
    return this.dealId === dealId && this.operationKey === operationKey;
  }

  withResult(result: GatewayOperationResult): PaymentOperation {
    return new PaymentOperation({ ...this, result });
  }
}
