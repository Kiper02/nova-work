export const AGREEMENT_STATUS_EVENT_TABLE = 'agreement_status_events';

export const AGREEMENT_STATUS_EVENT_COLUMN_NAMES = {
  id: 'id',
  agreementId: 'agreement_id',
  fromStatus: 'from_status',
  toStatus: 'to_status',
  actorId: 'actor_id',
  reason: 'reason',
  occurredAt: 'occurred_at',
} as const;

export const AGREEMENT_STATUS_EVENT_COLUMNS = {
  id: 'uuid',
  agreementId: 'uuid',
  fromStatus: 'varchar(24)',
  toStatus: 'varchar(24)',
  actorId: 'uuid',
  reason: 'varchar(500)',
  occurredAt: 'timestamptz',
} as const;

export const AGREEMENT_STATUS_EVENT_INDEXES = [
  'idx_agreement_status_events_agreement_occurred',
] as const;
