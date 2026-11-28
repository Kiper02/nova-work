import { AppError } from './AppError.js';
import type { ErrorCode, ErrorContext } from '../Enums/ErrorCode.js';

export class DomainError extends AppError {
  constructor(code: ErrorCode, context: ErrorContext = {}) {
    super(code, 'DOMAIN', context);
  }
}
