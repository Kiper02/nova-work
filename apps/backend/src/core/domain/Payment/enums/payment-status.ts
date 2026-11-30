export const BeneficiaryVerificationStatuses = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
} as const;

export const DealStatuses = {
  CREATED: 'CREATED',
  HELD: 'HELD',
  SPLIT: 'SPLIT',
  PAID: 'PAID',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
} as const;

export const DealSplitStatuses = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  FAILED: 'FAILED',
} as const;

export const PaymentOperationTypes = {
  HOLD: 'HOLD',
  SPLIT: 'SPLIT',
  PAYOUT: 'PAYOUT',
  STATUS: 'STATUS',
} as const;

export type BeneficiaryVerificationStatus =
  (typeof BeneficiaryVerificationStatuses)[keyof typeof BeneficiaryVerificationStatuses];

export type DealStatus = (typeof DealStatuses)[keyof typeof DealStatuses];

export type DealSplitStatus = (typeof DealSplitStatuses)[keyof typeof DealSplitStatuses];

export type PaymentOperationType =
  (typeof PaymentOperationTypes)[keyof typeof PaymentOperationTypes];

export type BeneficiarySubjectType =
  'INDIVIDUAL' | 'SELF_EMPLOYED' | 'SOLE_PROPRIETOR' | 'LEGAL_ENTITY';

const DEAL_TRANSITIONS: Readonly<Record<DealStatus, readonly DealStatus[]>> = {
  CREATED: [DealStatuses.HELD, DealStatuses.CANCELLED, DealStatuses.FAILED],
  HELD: [DealStatuses.SPLIT, DealStatuses.CANCELLED, DealStatuses.FAILED],
  SPLIT: [DealStatuses.PAID, DealStatuses.FAILED],
  PAID: [],
  FAILED: [],
  CANCELLED: [],
};

const BENEFICIARY_TRANSITIONS: Readonly<
  Record<BeneficiaryVerificationStatus, readonly BeneficiaryVerificationStatus[]>
> = {
  PENDING: [BeneficiaryVerificationStatuses.VERIFIED, BeneficiaryVerificationStatuses.REJECTED],
  VERIFIED: [],
  REJECTED: [BeneficiaryVerificationStatuses.PENDING],
};

export function canTransitionDealStatus(from: DealStatus, to: DealStatus): boolean {
  return DEAL_TRANSITIONS[from].includes(to);
}

export function canTransitionBeneficiaryStatus(
  from: BeneficiaryVerificationStatus,
  to: BeneficiaryVerificationStatus,
): boolean {
  return BENEFICIARY_TRANSITIONS[from].includes(to);
}
