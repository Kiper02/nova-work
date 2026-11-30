export const ERROR_CODES = [
  'AUTH.EMAIL_ALREADY_EXISTS',
  'AUTH.REGISTRATION_REJECTED',
  'AUTH.INVALID_CREDENTIALS',
  'AUTH.WEAK_PASSWORD',
  'AUTH.INVALID_EMAIL',
  'AUTH.SESSION_EXPIRED',
  'AUTH.OAUTH_INVALID_STATE',
  'AUTH.OAUTH_PROVIDER_UNAVAILABLE',
  'AUTH.FORBIDDEN',
  'TASKS.INVALID_FIELD',
  'TASKS.NOT_FOUND',
  'TASKS.FORBIDDEN',
  'TASKS.INVALID_STATE',
  'RESPONSES.INVALID_FIELD',
  'RESPONSES.NOT_FOUND',
  'RESPONSES.FORBIDDEN',
  'RESPONSES.INVALID_STATE',
  'RESPONSES.DUPLICATE_ACTIVE',
  'AGREEMENTS.INVALID_FIELD',
  'AGREEMENTS.NOT_FOUND',
  'AGREEMENTS.FORBIDDEN',
  'AGREEMENTS.INVALID_STATUS',
  'AGREEMENTS.ALREADY_EXISTS',
  'MESSAGES.INVALID_CONTENT',
  'MESSAGES.FORBIDDEN',
  'MESSAGES.CONVERSATION_READ_ONLY',
  'PAYMENTS.INVALID_REQUISITES',
  'PAYMENTS.INVALID_DEAL_STATE',
  'PAYMENTS.IDEMPOTENCY_CONFLICT',
  'PAYMENTS.DUPLICATE_EXTERNAL_ID',
  'PAYMENTS.INVALID_AMOUNT',
  'PAYMENTS.BENEFICIARY_NOT_VERIFIED',
  'PAYMENTS.GATEWAY_UNAVAILABLE',
  'PAYMENTS.ESCROW_HOLD_FAILED',
  'PAYMENTS.ESCROW_RELEASE_FAILED',
  'SYSTEM.VALIDATION_FAILED',
  'SYSTEM.NOT_FOUND',
  'SYSTEM.UNAVAILABLE',
  'SYSTEM.INVALID_CACHE_KEY',
  'SYSTEM.UNEXPECTED',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export type ErrorCategory = 'DOMAIN' | 'APPLICATION' | 'SYSTEM';

export type JsonValue =
  string | number | boolean | null | readonly JsonValue[] | { readonly [key: string]: JsonValue };

export type ErrorContext = Readonly<Record<string, JsonValue>>;

export interface TypedError {
  readonly code: ErrorCode;
  readonly category: ErrorCategory;
  readonly context: ErrorContext;
}

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && ERROR_CODES.some((candidate) => candidate === value);
}

export function isJsonValue(value: unknown): value is JsonValue {
  if (value === null) {
    return true;
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return true;
  }
  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }
  if (typeof value === 'object') {
    return Object.values(value).every(isJsonValue);
  }
  return false;
}

export function isErrorContext(value: unknown): value is ErrorContext {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(isJsonValue);
}

export function isTypedError(value: unknown): value is TypedError {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    isErrorCode(Reflect.get(value, 'code')) &&
    isErrorCategory(Reflect.get(value, 'category')) &&
    isErrorContext(Reflect.get(value, 'context'))
  );
}

export function isErrorCategory(value: unknown): value is ErrorCategory {
  return value === 'DOMAIN' || value === 'APPLICATION' || value === 'SYSTEM';
}
