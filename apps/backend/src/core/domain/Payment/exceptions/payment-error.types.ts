import type { ErrorCode } from '../../Shared/exceptions/error-code.js';

export type PaymentErrorCode = Extract<ErrorCode, `PAYMENTS.${string}`>;
