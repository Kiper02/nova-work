export const TASK_RESPONSE_TABLE = 'task_responses';

export const TASK_RESPONSE_COLUMN_NAMES = {
  id: 'id',
  taskId: 'task_id',
  performerId: 'performer_id',
  proposedPriceMinor: 'proposed_price_minor',
  proposedCompletionAt: 'proposed_completion_at',
  message: 'message',
  status: 'status',
  submittedAt: 'submitted_at',
  updatedAt: 'updated_at',
  decidedAt: 'decided_at',
} as const;

export const TASK_RESPONSE_COLUMNS = {
  id: 'uuid',
  taskId: 'uuid',
  performerId: 'uuid',
  proposedPriceMinor: 'bigint',
  proposedCompletionAt: 'timestamptz',
  message: 'varchar(2000)',
  status: 'varchar(16)',
  submittedAt: 'timestamptz',
  updatedAt: 'timestamptz',
  decidedAt: 'timestamptz',
} as const;

export const TASK_RESPONSE_INDEXES = [
  'idx_task_responses_task_status',
  'idx_task_responses_performer_status',
] as const;
