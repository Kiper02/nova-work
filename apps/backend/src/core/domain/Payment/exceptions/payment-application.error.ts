import type { ErrorContext } from '../../Shared/exceptions/error-code.js';
import { ApplicationError } from '../../Shared/exceptions/application-error.js';
import type { PaymentErrorCode } from './payment-error.types.js';

export class PaymentApplicationError extends ApplicationError {
  constructor(code: PaymentErrorCode, context: ErrorContext = {}) {
    super(code, context);
  }
}
