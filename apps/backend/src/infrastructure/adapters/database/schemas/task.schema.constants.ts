export const TASK_TABLE = 'tasks';

export const TASK_COLUMN_NAMES = {
  id: 'id',
  ownerId: 'owner_id',
  title: 'title',
  description: 'description',
  category: 'category',
  budgetMinor: 'budget_minor',
  currency: 'currency',
  deadlineAt: 'deadline_at',
  status: 'status',
  publishedAt: 'published_at',
  reviewSubmittedAt: 'review_submitted_at',
  completedAt: 'completed_at',
  cancelledAt: 'cancelled_at',
  selectedProposalId: 'selected_proposal_id',
  selectedPerformerId: 'selected_performer_id',
  escrowDealId: 'escrow_deal_id',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
} as const;

export const TASK_COLUMNS = {
  id: 'uuid',
  ownerId: 'uuid',
  title: 'varchar(120)',
  description: 'varchar(5000)',
  category: 'varchar(16)',
  budgetMinor: 'bigint',
  currency: 'char(3)',
  deadlineAt: 'timestamptz',
  status: 'varchar(16)',
  publishedAt: 'timestamptz',
  reviewSubmittedAt: 'timestamptz',
  completedAt: 'timestamptz',
  cancelledAt: 'timestamptz',
  selectedProposalId: 'uuid',
  selectedPerformerId: 'uuid',
  escrowDealId: 'uuid',
  createdAt: 'timestamptz',
  updatedAt: 'timestamptz',
} as const;

export const TASK_INDEXES = [
  'idx_tasks_owner_status',
  'idx_tasks_status_category_deadline',
  'idx_tasks_selected_proposal_id',
  'idx_tasks_escrow_deal_id',
] as const;
