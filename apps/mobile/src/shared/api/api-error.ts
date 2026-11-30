import type { ErrorContextDto } from '@shared/dto/common.js';
import { ApiErrorEnvelopeSchema } from '@shared/errors/api-error.js';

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
  const envelope = ApiErrorEnvelopeSchema.safeParse(payload);
  if (envelope.success) {
    return new ApiError({
      code: envelope.data.code,
      message: envelope.data.message,
      status,
      correlationId: envelope.data.correlationId,
      ...(envelope.data.context === undefined ? {} : { context: envelope.data.context }),
    });
  }
  return new ApiError({
    code: 'SYSTEM.UNEXPECTED',
    message: 'An unexpected error occurred. Please try again later.',
    status,
    correlationId: 'unknown',
  });
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  if (typeof error === 'object' && error !== null) {
    const message = Reflect.get(error, 'message');
    if (typeof message === 'string' && message.length > 0) {
      return message;
    }
  }
  return 'An unexpected error occurred. Please try again later.';
}

export function isSessionExpired(error: unknown): boolean {
  return (
    error instanceof ApiError && (error.code === 'AUTH.SESSION_EXPIRED' || error.status === 401)
  );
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
