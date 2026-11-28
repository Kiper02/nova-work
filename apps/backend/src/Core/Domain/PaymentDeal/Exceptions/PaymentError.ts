import type { ErrorCode, ErrorContext } from '../../Shared/Enums/ErrorCode.js';
import { ApplicationError } from '../../Shared/Exceptions/ApplicationError.js';
import { DomainError } from '../../Shared/Exceptions/DomainError.js';

export type PaymentErrorCode = Extract<ErrorCode, `PAYMENTS.${string}`>;

export const PAYMENT_ERROR_CODES: readonly PaymentErrorCode[] = [
  'PAYMENTS.INVALID_REQUISITES',
  'PAYMENTS.INVALID_DEAL_STATE',
  'PAYMENTS.IDEMPOTENCY_CONFLICT',
  'PAYMENTS.DUPLICATE_EXTERNAL_ID',
  'PAYMENTS.INVALID_AMOUNT',
  'PAYMENTS.BENEFICIARY_NOT_VERIFIED',
  'PAYMENTS.GATEWAY_UNAVAILABLE',
];

export class PaymentDomainError extends DomainError {
  constructor(code: PaymentErrorCode, context: ErrorContext = {}) {
    super(code, context);
  }
}

export class PaymentApplicationError extends ApplicationError {
  constructor(code: PaymentErrorCode, context: ErrorContext = {}) {
    super(code, context);
  }
}

export function isPaymentErrorCode(value: string): value is PaymentErrorCode {
  return PAYMENT_ERROR_CODES.some((candidate) => candidate === value);
}
