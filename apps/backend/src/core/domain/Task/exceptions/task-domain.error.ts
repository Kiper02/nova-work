import { DomainError } from '../../Shared/exceptions/domain-error.js';
import type { ErrorContext } from '../../Shared/exceptions/error-code.js';
import type { TaskErrorCode } from './task-domain.error.types.js';

export class TaskDomainError extends DomainError {
  constructor(code: TaskErrorCode, context: ErrorContext = {}) {
    super(code, context);
  }
}
