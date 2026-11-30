import type { CreatePaymentOperationInput } from './payment-operation.entity.types.js';
import { PaymentOperation } from './payment-operation.entity.js';

export class PaymentOperationEntityService {
  static createPaymentOperation(input: CreatePaymentOperationInput): PaymentOperation {
    return new PaymentOperation(input);
  }
}
