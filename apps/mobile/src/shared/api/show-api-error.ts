import { ApiErrorEnvelopeSchema } from '@shared/errors/api-error.js';
import Toast from 'react-native-toast-message';

export interface DisplayableApiError {
  readonly message: string;
  readonly code: string;
  readonly correlationId: string;
}

export function extractApiError(error: unknown): DisplayableApiError | null {
  if (error instanceof Error && error.message.length > 0) {
    return { message: error.message, code: 'SYSTEM.UNEXPECTED', correlationId: 'client' };
  }
  const envelope = ApiErrorEnvelopeSchema.safeParse(error);
  if (!envelope.success) {
    return null;
  }
  return {
    message: envelope.data.message,
    code: envelope.data.code,
    correlationId: envelope.data.correlationId,
  };
}

export function showApiError(error: unknown): boolean {
  const details = extractApiError(error);
  if (details === null) {
    return false;
  }
  Toast.show({ type: 'error', text1: 'Error', text2: details.message });
  return true;
}
