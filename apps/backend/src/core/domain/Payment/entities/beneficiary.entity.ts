import type { ErrorContext } from '../../Shared/exceptions/error-code.js';
import { PaymentDomainError } from '../exceptions/payment-domain.error.js';
import {
  BeneficiaryVerificationStatuses,
  canTransitionBeneficiaryStatus,
  type BeneficiarySubjectType,
  type BeneficiaryVerificationStatus,
} from '../enums/payment-status.js';
import type { BeneficiaryRequisites } from './beneficiary.entity.types.js';

export type { BeneficiaryRequisites, CreateBeneficiaryInput } from './beneficiary.entity.types.js';
export { BeneficiaryEntityService } from './beneficiary.entity.service.js';

export class Beneficiary {
  readonly id: string;
  readonly userId: string;
  readonly subjectType: BeneficiarySubjectType;
  readonly verificationStatus: BeneficiaryVerificationStatus;
  readonly requisites: BeneficiaryRequisites;
  readonly providerExternalId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(input: {
    readonly id: string;
    readonly userId: string;
    readonly subjectType: BeneficiarySubjectType;
    readonly requisites: BeneficiaryRequisites;
    readonly providerExternalId: string | null;
    readonly verificationStatus?: BeneficiaryVerificationStatus;
    readonly createdAt?: string;
    readonly updatedAt?: string;
  }) {
    const createdAt = input.createdAt ?? new Date().toISOString();
    this.id = input.id;
    this.userId = input.userId;
    this.subjectType = input.subjectType;
    this.verificationStatus = input.verificationStatus ?? BeneficiaryVerificationStatuses.PENDING;
    this.requisites = { ...input.requisites };
    this.providerExternalId = input.providerExternalId;
    this.createdAt = createdAt;
    this.updatedAt = input.updatedAt ?? createdAt;
  }

  transition(
    to: BeneficiaryVerificationStatus,
    updatedAt: string = new Date().toISOString(),
  ): Beneficiary {
    if (!canTransitionBeneficiaryStatus(this.verificationStatus, to)) {
      const context: ErrorContext = {
        field: 'verificationStatus',
        from: this.verificationStatus,
        to,
      };
      throw new PaymentDomainError('PAYMENTS.INVALID_DEAL_STATE', context);
    }
    return new Beneficiary({ ...this, verificationStatus: to, updatedAt });
  }

  withProviderExternalId(providerExternalId: string): Beneficiary {
    return new Beneficiary({ ...this, providerExternalId });
  }

  isVerified(): boolean {
    return this.verificationStatus === BeneficiaryVerificationStatuses.VERIFIED;
  }

  belongsTo(userId: string): boolean {
    return this.userId === userId;
  }

  maskedAccountNumber(): string {
    return `****${(this.requisites['accountNumber'] ?? '').slice(-4)}`;
  }

  holderName(): string {
    return this.requisites['fullName'] ?? this.requisites['legalName'] ?? '';
  }

  bankName(): string {
    return this.requisites['bankName'] ?? '';
  }
}
