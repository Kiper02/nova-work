import type { BeneficiarySubjectType } from '../../domain/Payment/enums/payment-status.js';
import type { BeneficiaryRequisites } from '../../domain/Payment/entities/beneficiary.entity.types.js';

export interface RegisterBeneficiaryInput {
  readonly userId: string;
  readonly subjectType: BeneficiarySubjectType;
  readonly requisites: BeneficiaryRequisites;
  readonly providerExternalId?: string;
  readonly correlationId: string;
}
