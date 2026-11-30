import type { GatewayOperationResult } from '../entities/payment-operation.entity.types.js';
import type { PaymentOperationType } from '../enums/payment-status.js';

export interface IdempotencyExecution {
  readonly dealId: string;
  readonly userId: string;
  readonly operationKey: string;
  readonly type: PaymentOperationType;
  readonly payloadHash: string;
  readonly correlationId: string;
  readonly execute: () => Promise<GatewayOperationResult>;
}
