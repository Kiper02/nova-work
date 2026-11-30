export const AGREEMENT_TABLE = 'agreements';

export const AGREEMENT_COLUMN_NAMES = {
  id: 'id',
  reference: 'reference',
  taskId: 'task_id',
  responseId: 'response_id',
  customerId: 'customer_id',
  performerId: 'performer_id',
  scope: 'scope',
  responsePriceMinor: 'response_price_minor',
  responseCompletionAt: 'response_completion_at',
  responseMessage: 'response_message',
  amountMinor: 'amount_minor',
  currency: 'currency',
  completionTargetAt: 'completion_target_at',
  status: 'status',
  customerConfirmedAt: 'customer_confirmed_at',
  performerConfirmedAt: 'performer_confirmed_at',
  completionSubmittedAt: 'completion_submitted_at',
  completedAt: 'completed_at',
  cancelledAt: 'cancelled_at',
  cancellationReason: 'cancellation_reason',
  paymentDealId: 'payment_deal_id',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
} as const;

export const AGREEMENT_COLUMNS = {
  id: 'uuid',
  reference: 'varchar(32)',
  taskId: 'uuid',
  responseId: 'uuid',
  customerId: 'uuid',
  performerId: 'uuid',
  scope: 'varchar(5000)',
  responsePriceMinor: 'bigint',
  responseCompletionAt: 'timestamptz',
  responseMessage: 'varchar(2000)',
  amountMinor: 'bigint',
  currency: 'char(3)',
  completionTargetAt: 'timestamptz',
  status: 'varchar(24)',
  customerConfirmedAt: 'timestamptz',
  performerConfirmedAt: 'timestamptz',
  completionSubmittedAt: 'timestamptz',
  completedAt: 'timestamptz',
  cancelledAt: 'timestamptz',
  cancellationReason: 'varchar(500)',
  paymentDealId: 'uuid',
  createdAt: 'timestamptz',
  updatedAt: 'timestamptz',
} as const;

export const AGREEMENT_INDEXES = [
  'idx_agreements_customer_status',
  'idx_agreements_performer_status',
] as const;

export const AGREEMENT_UNIQUE_CONSTRAINTS = [
  'uq_agreements_reference',
  'uq_agreements_task',
  'uq_agreements_response',
] as const;
