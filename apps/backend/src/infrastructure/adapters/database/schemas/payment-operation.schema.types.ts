import type { PaymentOperationType } from '../../../../core/domain/Payment/enums/payment-status.js';

export interface PaymentOperationOrmRow {
  readonly operationKey: string;
  readonly dealId: string;
  readonly type: PaymentOperationType;
  readonly payloadHash: string;
  readonly resultJson: string;
  readonly createdAt: string;
}
