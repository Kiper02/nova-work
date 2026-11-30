import type { TaskResponseStatus } from '@shared/constants/index.js';
import {
  TASK_RESPONSE_ACTIVE_STATUSES,
  TASK_RESPONSE_TERMINAL_STATUSES,
} from './task-response-status.constants.js';

export class TaskResponseStatusPolicy {
  static isActive(status: TaskResponseStatus): boolean {
    return TASK_RESPONSE_ACTIVE_STATUSES.includes(status);
  }

  static isTerminal(status: TaskResponseStatus): boolean {
    return TASK_RESPONSE_TERMINAL_STATUSES.includes(status);
  }
}
