import type { ErrorContext } from '../../Shared/exceptions/error-code.js';
import { DomainError } from '../../Shared/exceptions/domain-error.js';
import type { PaymentErrorCode } from './payment-error.types.js';

export class PaymentDomainError extends DomainError {
  constructor(code: PaymentErrorCode, context: ErrorContext = {}) {
    super(code, context);
  }
}
