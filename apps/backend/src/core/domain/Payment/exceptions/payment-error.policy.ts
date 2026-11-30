import { PAYMENT_ERROR_CODES } from './payment-error.constants.js';
import type { PaymentErrorCode } from './payment-error.types.js';

export class PaymentErrorPolicy {
  static isPaymentErrorCode(value: string): value is PaymentErrorCode {
    return PAYMENT_ERROR_CODES.some((candidate) => candidate === value);
  }
}
