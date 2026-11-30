import { TASK_ERROR_CODES } from './task-domain.error.constants.js';
import type { TaskErrorCode } from './task-domain.error.types.js';

export class TaskDomainErrorPolicy {
  static isTaskErrorCode(value: string): value is TaskErrorCode {
    return TASK_ERROR_CODES.some((candidate) => candidate === value);
  }
}
