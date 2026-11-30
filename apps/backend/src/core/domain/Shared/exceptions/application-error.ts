import { AppError } from './app-error.js';
import type { ErrorCode, ErrorContext } from './error-code.js';

export class ApplicationError extends AppError {
  constructor(code: ErrorCode, context: ErrorContext = {}) {
    super(code, 'APPLICATION', context);
  }
}
