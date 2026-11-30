'use client';

import { toast } from '../ui/toaster';
import { apiErrorMessage } from './api-error';

export type ApiErrorToastHandler = (error: unknown) => void;

export function useApiErrorToast(): ApiErrorToastHandler {
  return (error: unknown): void => {
    toast.error('Request failed', { description: apiErrorMessage(error) });
  };
}

export function showApiErrorToast(error: unknown): void {
  toast.error(apiErrorMessage(error));
}
