import type {
  BeneficiarySubjectType,
  BeneficiaryVerificationStatus,
} from '../../../../core/domain/Payment/enums/payment-status.js';

export interface BeneficiaryOrmRow {
  readonly id: string;
  readonly userId: string;
  readonly subjectType: BeneficiarySubjectType;
  readonly verificationStatus: BeneficiaryVerificationStatus;
  readonly requisitesJson: string;
  readonly providerExternalId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}
