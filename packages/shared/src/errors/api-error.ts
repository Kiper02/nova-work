import type { ErrorContextDto } from '../dto/common.js';

export interface ApiErrorEnvelope {
  readonly code: string;
  readonly message: string;
  readonly context?: ErrorContextDto;
  readonly correlationId: string;
}

export function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const code = Reflect.get(value, 'code');
  const message = Reflect.get(value, 'message');
  const correlationId = Reflect.get(value, 'correlationId');
  return (
    typeof code === 'string' && typeof message === 'string' && typeof correlationId === 'string'
  );
}
