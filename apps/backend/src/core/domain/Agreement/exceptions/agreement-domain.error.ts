import { DomainError } from '../../Shared/exceptions/domain-error.js';
import type { ErrorContext } from '../../Shared/exceptions/error-code.js';
import type { AgreementErrorCode } from './agreement-domain.error.types.js';

export class AgreementDomainError extends DomainError {
  constructor(code: AgreementErrorCode, context: ErrorContext = {}) {
    super(code, context);
  }
}
