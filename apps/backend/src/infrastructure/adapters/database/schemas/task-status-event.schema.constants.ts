export const TASK_STATUS_EVENT_TABLE = 'task_status_events';

export const TASK_STATUS_EVENT_COLUMN_NAMES = {
  id: 'id',
  taskId: 'task_id',
  fromStatus: 'from_status',
  toStatus: 'to_status',
  actorId: 'actor_id',
  reason: 'reason',
  occurredAt: 'occurred_at',
} as const;

export const TASK_STATUS_EVENT_COLUMNS = {
  id: 'uuid',
  taskId: 'uuid',
  fromStatus: 'varchar(24)',
  toStatus: 'varchar(24)',
  actorId: 'uuid',
  reason: 'varchar(500)',
  occurredAt: 'timestamptz',
} as const;

export const TASK_STATUS_EVENT_INDEXES = ['idx_task_status_events_task_occurred'] as const;
