import type {
  BeneficiaryDto,
  BeneficiarySubjectType,
  BeneficiaryVerificationStatus,
  CreateBeneficiaryRequestDto,
} from '@shared/dto/payments.js';
import { toJsonLike, TypedHttpClient } from '../../../shared/api/typed-request.js';

export interface BeneficiaryEntityView {
  readonly id: string;
  readonly userId: string;
  readonly subjectType: BeneficiarySubjectType;
  readonly verificationStatus: BeneficiaryVerificationStatus;
  readonly accountMask: string;
  readonly providerExternalId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function mapBeneficiaryDto(value: unknown): BeneficiaryEntityView {
  if (!isRecord(value)) {
    throw new Error('Invalid beneficiary DTO');
  }
  const summary = value['requisiteSummary'];
  if (!isRecord(summary)) {
    throw new Error('Invalid beneficiary DTO');
  }
  return {
    id: String(value['id']),
    userId: String(value['userId']),
    subjectType: value['subjectType'] as BeneficiarySubjectType,
    verificationStatus: value['verificationStatus'] as BeneficiaryVerificationStatus,
    accountMask: String(summary['accountMask'] ?? ''),
    providerExternalId:
      typeof value['providerExternalId'] === 'string' ? value['providerExternalId'] : null,
    createdAt: String(value['createdAt']),
    updatedAt: String(value['updatedAt']),
  };
}

export interface BeneficiaryApi {
  list(): Promise<readonly BeneficiaryEntityView[]>;
  create(input: CreateBeneficiaryRequestDto): Promise<BeneficiaryEntityView>;
}

export function createBeneficiaryApi(http: TypedHttpClient): BeneficiaryApi {
  return {
    async list(): Promise<readonly BeneficiaryEntityView[]> {
      const payload = await http.get('/payments/beneficiaries');
      return Array.isArray(payload) ? payload.map(mapBeneficiaryDto) : [];
    },
    async create(input: CreateBeneficiaryRequestDto): Promise<BeneficiaryEntityView> {
      return mapBeneficiaryDto(await http.post('/payments/beneficiaries', toJsonLike(input)));
    },
  };
}

export type { BeneficiaryDto };
