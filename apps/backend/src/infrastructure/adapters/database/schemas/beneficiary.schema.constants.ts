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
