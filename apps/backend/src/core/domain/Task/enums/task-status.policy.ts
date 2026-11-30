import type { TaskStatus } from '@shared/constants/index.js';
import { TASK_EDITABLE_STATUSES, TASK_TERMINAL_STATUSES } from './task-status.constants.js';

export class TaskStatusPolicy {
  static isTerminal(status: TaskStatus): boolean {
    return TASK_TERMINAL_STATUSES.includes(status);
  }

  static canBeEdited(status: TaskStatus): boolean {
    return TASK_EDITABLE_STATUSES.includes(status);
  }
}
