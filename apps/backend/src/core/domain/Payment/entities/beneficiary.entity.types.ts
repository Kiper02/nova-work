import type { BeneficiarySubjectType } from '../enums/payment-status.js';

export type BeneficiaryRequisites = Readonly<Record<string, string>>;

export interface CreateBeneficiaryInput {
  readonly id: string;
  readonly userId: string;
  readonly subjectType: BeneficiarySubjectType;
  readonly requisites: BeneficiaryRequisites;
  readonly providerExternalId: string | null;
  readonly createdAt?: string;
}
