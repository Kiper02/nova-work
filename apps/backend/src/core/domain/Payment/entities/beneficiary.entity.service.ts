import type { BeneficiaryVerificationStatus } from '../enums/payment-status.js';
import type { CreateBeneficiaryInput } from './beneficiary.entity.types.js';
import { Beneficiary } from './beneficiary.entity.js';

export class BeneficiaryEntityService {
  static createBeneficiary(input: CreateBeneficiaryInput): Beneficiary {
    return new Beneficiary(input);
  }

  static transitionBeneficiary(

    beneficiary: Beneficiary,
    to: BeneficiaryVerificationStatus,
    updatedAt: string = new Date().toISOString(),
  ): Beneficiary {
    return beneficiary.transition(to, updatedAt);
  }

  static isVerified(beneficiary: Beneficiary): boolean {
    return beneficiary.isVerified();
  }
}
