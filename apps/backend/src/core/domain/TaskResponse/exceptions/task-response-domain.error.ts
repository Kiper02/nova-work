import { DomainError } from '../../Shared/exceptions/domain-error.js';
import type { ErrorContext } from '../../Shared/exceptions/error-code.js';
import type { TaskResponseErrorCode } from './task-response-domain.error.types.js';

export class TaskResponseDomainError extends DomainError {
  constructor(code: TaskResponseErrorCode, context: ErrorContext = {}) {
    super(code, context);
  }
}
