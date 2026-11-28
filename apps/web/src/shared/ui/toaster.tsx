import {
  isApiErrorEnvelope,
  type ApiErrorEnvelope,
} from '../../../../../packages/shared/src/errors/api-error.js';
import { clientErrorMessage } from '../api/typed-request.js';

export interface Toast {
  readonly id: string;
  readonly message: string;
  readonly tone: 'error' | 'success';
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

function messageFromError(error: unknown): string {
  const fromClientError = clientErrorMessage(error);
  if (fromClientError.length > 0) {
    return fromClientError;
  }
  return envelopeFrom(error)?.message ?? '';
}

export class Toaster {
  private readonly toasts: Toast[] = [];

  show(message: string, tone: 'error' | 'success' = 'success'): Toast {
    const toast: Toast = {
      id: `toast-${this.toasts.length + 1}`,
      message,
      tone,
    };
    this.toasts.push(toast);
    return toast;
  }

  showApiError(error: unknown): Toast | null {
    const message = messageFromError(error);
    return message.length === 0 ? null : this.show(message, 'error');
  }

  snapshot(): readonly Toast[] {
    return [...this.toasts];
  }
}

export const toaster = new Toaster();
