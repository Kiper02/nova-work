import { TASK_RESPONSE_STATUSES, type TaskResponseStatus } from '@shared/constants/index.js';

export const TaskResponseStatuses = {
  SUBMITTED: 'SUBMITTED',
  UPDATED: 'UPDATED',
  WITHDRAWN: 'WITHDRAWN',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
} as const satisfies Record<TaskResponseStatus, TaskResponseStatus>;

export const TASK_RESPONSE_STATUS_VALUES = TASK_RESPONSE_STATUSES;

export const TASK_RESPONSE_ACTIVE_STATUSES: readonly TaskResponseStatus[] = [
  TaskResponseStatuses.SUBMITTED,
  TaskResponseStatuses.UPDATED,
];

export const TASK_RESPONSE_TERMINAL_STATUSES: readonly TaskResponseStatus[] = [
  TaskResponseStatuses.WITHDRAWN,
  TaskResponseStatuses.ACCEPTED,
  TaskResponseStatuses.REJECTED,
];
