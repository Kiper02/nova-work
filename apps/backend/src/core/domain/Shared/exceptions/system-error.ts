import { AppError } from './app-error.js';
import type { ErrorCode, ErrorContext } from './error-code.js';

export class SystemError extends AppError {
  constructor(code: ErrorCode, context: ErrorContext = {}) {
    super(code, 'SYSTEM', context);
  }
}
