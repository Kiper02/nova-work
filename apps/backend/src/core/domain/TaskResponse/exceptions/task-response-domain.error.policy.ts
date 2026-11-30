import { TASK_RESPONSE_ERROR_CODES } from './task-response-domain.error.constants.js';
import type { TaskResponseErrorCode } from './task-response-domain.error.types.js';

export class TaskResponseDomainErrorPolicy {
  static isTaskResponseErrorCode(value: string): value is TaskResponseErrorCode {
    return TASK_RESPONSE_ERROR_CODES.some((candidate) => candidate === value);
  }
}
