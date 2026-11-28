import type { ErrorContextDto } from '../../../../../packages/shared/src/dto/common.js';
import { isApiErrorEnvelope } from '../../../../../packages/shared/src/errors/api-error.js';

export interface ApiErrorInput {
  readonly code: string;
  readonly message: string;
  readonly status: number;
  readonly correlationId: string;
  readonly context?: ErrorContextDto;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly correlationId: string;
  readonly context?: ErrorContextDto;

  constructor(input: ApiErrorInput) {
    super(input.message);
    this.name = 'ApiError';
    this.code = input.code;
    this.status = input.status;
    this.correlationId = input.correlationId;
    if (input.context !== undefined) {
      this.context = input.context;
    }
  }
}

export function mapApiError(payload: unknown, status: number): ApiError {
  if (isApiErrorEnvelope(payload)) {
    return new ApiError({
      code: payload.code,
      message: payload.message,
      status,
      correlationId: payload.correlationId,
      ...(payload.context !== undefined ? { context: payload.context } : {}),
    });
  }
  return new ApiError({
    code: 'SYSTEM.UNEXPECTED',
    message: 'An unexpected error occurred. Please try again later.',
    status,
    correlationId: 'unknown',
  });
}

export function isSessionExpired(error: ApiError): boolean {
  return error.code === 'AUTH.SESSION_EXPIRED' || error.status === 401;
}

export function alertMessage(error: ApiError): string {
  return error.message;
}

export type SessionExpiredListener = () => void;

export class SessionExpiredEvent {
  private readonly listeners: SessionExpiredListener[] = [];

  subscribe(listener: SessionExpiredListener): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index >= 0) {
        this.listeners.splice(index, 1);
      }
    };
  }

  emit(): void {
    for (const listener of [...this.listeners]) {
      listener();
    }
  }
}
