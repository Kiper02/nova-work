import { TASK_STATUSES, type TaskStatus } from '@shared/constants/index.js';

export const TaskStatuses = {
  DRAFT: 'DRAFT',
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  REVIEW: 'REVIEW',
  COMPLETED: 'COMPLETED',
  IN_DEAL: 'IN_DEAL',
  CLOSED: 'CLOSED',
  CANCELLED: 'CANCELLED',
} as const satisfies Record<TaskStatus, TaskStatus>;

export const TASK_STATUS_VALUES = TASK_STATUSES;

export const TASK_TERMINAL_STATUSES: readonly TaskStatus[] = [
  TaskStatuses.COMPLETED,
  TaskStatuses.CLOSED,
  TaskStatuses.CANCELLED,
];

export const TASK_EDITABLE_STATUSES: readonly TaskStatus[] = [
  TaskStatuses.DRAFT,
  TaskStatuses.OPEN,
];
