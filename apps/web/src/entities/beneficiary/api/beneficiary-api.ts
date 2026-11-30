import type { IHttpClient } from '@shared/contracts/http-client.port';
import type { BeneficiaryDto } from '@shared/dto/payments';
import {
  BeneficiaryDtoSchema,
  BeneficiaryListDtoSchema,
  createBeneficiarySchema,
} from '@shared/schemas/payments';
import { getWebHttpClient } from '../../../shared/api/client';

export interface BeneficiaryEntityView {
  readonly id: string;
  readonly userId: string;
  readonly subjectType: BeneficiaryDto['subjectType'];
  readonly verificationStatus: BeneficiaryDto['verificationStatus'];
  readonly holder: string;
  readonly accountMask: string;
  readonly bankName: string;
  readonly providerExternalId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

function toView(dto: BeneficiaryDto): BeneficiaryEntityView {
  return {
    id: dto.id,
    userId: dto.userId,
    subjectType: dto.subjectType,
    verificationStatus: dto.verificationStatus,
    holder: dto.requisiteSummary.holder,
    accountMask: dto.requisiteSummary.accountMask,
    bankName: dto.requisiteSummary.bankName,
    providerExternalId: dto.providerExternalId,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

export class BeneficiaryApi {
  constructor(private readonly http: IHttpClient) {}

  async list(): Promise<readonly BeneficiaryEntityView[]> {
    const payload = BeneficiaryListDtoSchema.parse(await this.http.get('/payments/beneficiaries'));
    return payload.map(toView);
  }

  async create(input: unknown): Promise<BeneficiaryEntityView> {
    const body = createBeneficiarySchema.parse(input);
    const payload = BeneficiaryDtoSchema.parse(
      await this.http.post('/payments/beneficiaries', body),
    );
    return toView(payload);
  }
}

export const beneficiaryApi = new BeneficiaryApi(getWebHttpClient());
