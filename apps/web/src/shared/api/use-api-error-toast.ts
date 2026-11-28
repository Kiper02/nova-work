import { toaster, type Toaster } from '../ui/toaster.js';

export type ApiErrorToastHandler = (error: unknown) => void;

export function useApiErrorToast(instance: Toaster = toaster): ApiErrorToastHandler {
  return (error: unknown): void => {
    instance.showApiError(error);
  };
}

export function showApiErrorToast(error: unknown): void {
  useApiErrorToast()(error);
}
