import {
  ERROR_CODES,
  isErrorCategory,
  isErrorCode,
  isErrorContext,
  type ErrorCategory,
  type ErrorCode,
  type ErrorContext,
  type TypedError,
} from '../Enums/ErrorCode.js';

export class AppError implements TypedError {
  readonly code: ErrorCode;
  readonly category: ErrorCategory;
  readonly context: ErrorContext;

  constructor(code: ErrorCode, category: ErrorCategory, context: ErrorContext = {}) {
    this.code = code;
    this.category = category;
    this.context = context;
  }

  toTypedError(): TypedError {
    return {
      code: this.code,
      category: this.category,
      context: this.context,
    };
  }
}

export function isAppError(value: unknown): value is AppError {
  if (value instanceof AppError) {
    return true;
  }
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    isErrorCode(Reflect.get(value, 'code')) &&
    isErrorCategory(Reflect.get(value, 'category')) &&
    isErrorContext(Reflect.get(value, 'context'))
  );
}

export function isKnownErrorCode(code: string): boolean {
  return ERROR_CODES.some((candidate) => candidate === code);
}
