import type {
  BeneficiarySubjectType,
  BeneficiaryVerificationStatus,
} from '../../../../Core/Domain/PaymentDeal/Enums/PaymentStatus.js';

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

export const BENEFICIARY_TABLE = 'beneficiaries';

export const BENEFICIARY_COLUMNS = {
  id: 'uuid',
  userId: 'uuid',
  subjectType: 'varchar(32)',
  verificationStatus: 'varchar(16)',
  requisitesJson: 'jsonb',
  providerExternalId: 'varchar(128)',
  createdAt: 'timestamptz',
  updatedAt: 'timestamptz',
} as const;

export class BeneficiarySchema {
  static readonly tableName = BENEFICIARY_TABLE;
  static readonly columns = BENEFICIARY_COLUMNS;
  static readonly uniqueConstraints = ['uq_beneficiaries_provider_external_id'];
  static readonly indexes = ['idx_beneficiaries_user_id'];

  readonly row: BeneficiaryOrmRow;

  constructor(row: BeneficiaryOrmRow) {
    this.row = row;
  }
}
