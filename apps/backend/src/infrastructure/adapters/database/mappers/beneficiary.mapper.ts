import { Beneficiary } from '../../../../core/domain/Payment/entities/beneficiary.entity.js';
import type { BeneficiaryRequisites } from '../../../../core/domain/Payment/entities/beneficiary.entity.types.js';
import type { BeneficiaryOrmRow } from '../schemas/beneficiary.schema.types.js';

function parseRequisites(json: string): BeneficiaryRequisites {
  const parsed: unknown = JSON.parse(json);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Invalid beneficiary requisites row');
  }
  const requisites: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value !== 'string') {
      throw new Error('Invalid beneficiary requisites row');
    }
    requisites[key] = value;
  }
  return requisites;
}

export function beneficiaryToRow(beneficiary: Beneficiary): BeneficiaryOrmRow {
  return {
    id: beneficiary.id,
    userId: beneficiary.userId,
    subjectType: beneficiary.subjectType,
    verificationStatus: beneficiary.verificationStatus,
    requisitesJson: JSON.stringify(beneficiary.requisites),
    providerExternalId: beneficiary.providerExternalId,
    createdAt: beneficiary.createdAt,
    updatedAt: beneficiary.updatedAt,
  };
}

export function beneficiaryFromRow(row: BeneficiaryOrmRow): Beneficiary {
  return new Beneficiary({
    id: row.id,
    userId: row.userId,
    subjectType: row.subjectType,
    verificationStatus: row.verificationStatus,
    requisites: parseRequisites(row.requisitesJson),
    providerExternalId: row.providerExternalId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
