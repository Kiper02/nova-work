import {
  isApiErrorEnvelope,
  type ApiErrorEnvelope,
} from '../../../../../packages/shared/src/errors/api-error.js';
import { showAlert } from '../ui/alert.js';

export interface DisplayableApiError {
  readonly message: string;
  readonly code: string;
  readonly correlationId: string;
}

function envelopeFrom(error: unknown): ApiErrorEnvelope | null {
  if (isApiErrorEnvelope(error)) {
    return error;
  }
  if (typeof error === 'object' && error !== null) {
    const nested = Reflect.get(error, 'envelope');
    if (isApiErrorEnvelope(nested)) {
      return nested;
    }
  }
  return null;
}

export function extractApiError(error: unknown): DisplayableApiError | null {
  const envelope = envelopeFrom(error);
  if (envelope === null) {
    return null;
  }
  return {
    message: envelope.message,
    code: envelope.code,
    correlationId: envelope.correlationId,
  };
}

export function showApiError(error: unknown): boolean {
  const details = extractApiError(error);
  if (details === null) {
    return false;
  }
  showAlert('Error', details.message);
  return true;
}
