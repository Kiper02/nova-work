import { AGREEMENT_STATUSES, type AgreementStatus } from '@shared/constants/index.js';

export const AgreementStatuses = {
  PENDING_CONFIRMATION: 'PENDING_CONFIRMATION',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const satisfies Record<AgreementStatus, AgreementStatus>;

export const AGREEMENT_STATUS_VALUES = AGREEMENT_STATUSES;

export const AGREEMENT_TERMINAL_STATUSES: readonly AgreementStatus[] = [
  AgreementStatuses.COMPLETED,
  AgreementStatuses.CANCELLED,
];

export const AGREEMENT_CANCELLABLE_STATUSES: readonly AgreementStatus[] = [
  AgreementStatuses.PENDING_CONFIRMATION,
  AgreementStatuses.ACTIVE,
];
