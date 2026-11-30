import type { Beneficiary } from '../entities/beneficiary.entity.js';

export class BeneficiaryService {
  belongsTo(beneficiary: Beneficiary, userId: string): boolean {
    return beneficiary.belongsTo(userId);
  }

  maskedAccountNumber(beneficiary: Beneficiary): string {
    return beneficiary.maskedAccountNumber();
  }

  holderName(beneficiary: Beneficiary): string {
    return beneficiary.holderName();
  }

  bankName(beneficiary: Beneficiary): string {
    return beneficiary.bankName();
  }
}
