import type { TaskErrorCode } from './task-domain.error.types.js';

export const TASK_ERROR_CODES: readonly TaskErrorCode[] = [
  'TASKS.INVALID_FIELD',
  'TASKS.NOT_FOUND',
  'TASKS.FORBIDDEN',
  'TASKS.INVALID_STATE',
];
