import type { ErrorContext } from '../../Shared/Enums/ErrorCode.js';
import { PaymentDomainError } from '../../PaymentDeal/Exceptions/PaymentError.js';
import {
  BeneficiaryVerificationStatuses,
  canTransitionBeneficiaryStatus,
  type BeneficiarySubjectType,
  type BeneficiaryVerificationStatus,
} from '../../PaymentDeal/Enums/PaymentStatus.js';

export type BeneficiaryRequisites = Readonly<Record<string, string>>;

export interface Beneficiary {
  readonly id: string;
  readonly userId: string;
  readonly subjectType: BeneficiarySubjectType;
  readonly verificationStatus: BeneficiaryVerificationStatus;
  readonly requisites: BeneficiaryRequisites;
  readonly providerExternalId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateBeneficiaryInput {
  readonly id: string;
  readonly userId: string;
  readonly subjectType: BeneficiarySubjectType;
  readonly requisites: BeneficiaryRequisites;
  readonly providerExternalId: string | null;
  readonly createdAt?: string;
}

export function createBeneficiary(input: CreateBeneficiaryInput): Beneficiary {
  const createdAt = input.createdAt ?? new Date().toISOString();
  return {
    id: input.id,
    userId: input.userId,
    subjectType: input.subjectType,
    verificationStatus: BeneficiaryVerificationStatuses.PENDING,
    requisites: { ...input.requisites },
    providerExternalId: input.providerExternalId,
    createdAt,
    updatedAt: createdAt,
  };
}

export function transitionBeneficiary(
  beneficiary: Beneficiary,
  to: BeneficiaryVerificationStatus,
  updatedAt: string = new Date().toISOString(),
): Beneficiary {
  if (!canTransitionBeneficiaryStatus(beneficiary.verificationStatus, to)) {
    const context: ErrorContext = {
      field: 'verificationStatus',
      from: beneficiary.verificationStatus,
      to,
    };
    throw new PaymentDomainError('PAYMENTS.INVALID_DEAL_STATE', context);
  }
  return { ...beneficiary, verificationStatus: to, updatedAt };
}

export function isVerified(beneficiary: Beneficiary): boolean {
  return beneficiary.verificationStatus === BeneficiaryVerificationStatuses.VERIFIED;
}
