import type { IHttpClient } from '@shared/contracts/http-client.port.js';
import type { PaginationMetaDto } from '@shared/dto/common.js';
import type {
  AgreementDto,
  ListMyAgreementsQueryDto,
  StatusEventDto,
} from '@shared/dto/agreement.js';
import { AgreementDtoSchema, listMyAgreementsQuerySchema } from '@shared/schemas/agreement.js';
import { paginatedDtoSchema } from '@shared/schemas/pagination.js';
import type { z } from 'zod';
import { getMobileHttpClient } from '../../../shared/api/client.js';

export type ListMyAgreementsInput = z.input<typeof listMyAgreementsQuerySchema>;

export type AgreementView = Omit<AgreementDto, 'statusEvents'> & {
  readonly statusEvents: readonly StatusEventDto[];
};

export interface AgreementPage {
  readonly data: readonly AgreementView[];
  readonly meta: PaginationMetaDto;
}

function toView(dto: AgreementDto): AgreementView {
  return { ...dto, statusEvents: dto.statusEvents };
}

function agreementPath(agreementId: string): string {
  return `/agreements/${encodeURIComponent(agreementId)}`;
}

function responsePath(responseId: string): string {
  return `/responses/${encodeURIComponent(responseId)}`;
}

function queryString(values: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }
  return parts.length === 0 ? '' : `?${parts.join('&')}`;
}

export class AgreementApi {
  constructor(private readonly http: IHttpClient) {}

  async get(agreementId: string): Promise<AgreementView> {
    return toView(AgreementDtoSchema.parse(await this.http.get(agreementPath(agreementId))));
  }

  async listMine(query: ListMyAgreementsInput = {}): Promise<AgreementPage> {
    const params: ListMyAgreementsQueryDto = listMyAgreementsQuerySchema.parse(query);
    const payload = paginatedDtoSchema(AgreementDtoSchema).parse(
      await this.http.get(
        `/agreements/mine${queryString({
          status: params.status,
          page: params.page,
          limit: params.limit,
        })}`,
      ),
    );
    return { data: payload.data.map(toView), meta: payload.meta };
  }

  async acceptResponse(responseId: string): Promise<AgreementView> {
    return toView(
      AgreementDtoSchema.parse(await this.http.post(`${responsePath(responseId)}/accept`)),
    );
  }
}

export const agreementApi = new AgreementApi(getMobileHttpClient());
