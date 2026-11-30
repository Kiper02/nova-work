import type { TaskResponseErrorCode } from './task-response-domain.error.types.js';

export const TASK_RESPONSE_ERROR_CODES: readonly TaskResponseErrorCode[] = [
  'RESPONSES.INVALID_FIELD',
  'RESPONSES.NOT_FOUND',
  'RESPONSES.FORBIDDEN',
  'RESPONSES.INVALID_STATE',
  'RESPONSES.DUPLICATE_ACTIVE',
];
