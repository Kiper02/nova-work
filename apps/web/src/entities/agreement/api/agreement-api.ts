import type { IHttpClient } from '@shared/contracts/http-client.port';
import type { PaginatedDto } from '@shared/dto/common';
import type {
  AgreementDto,
  CancelAgreementRequestDto,
  ListMyAgreementsQueryDto,
  RejectAgreementRequestDto,
  StatusEventDto,
} from '@shared/dto/agreement';
import { paginatedDtoSchema } from '@shared/schemas/pagination';
import {
  AgreementDtoSchema,
  agreementIdSchema,
  cancelAgreementSchema,
  listMyAgreementsQuerySchema,
  rejectAgreementSchema,
  StatusEventDtoSchema,
} from '@shared/schemas/agreement';
import { taskResponseIdSchema } from '@shared/schemas/task-response';
import { getWebHttpClient } from '../../../shared/api/client';

export interface AgreementEntityView {
  readonly id: string;
  readonly reference: string;
  readonly taskId: string;
  readonly responseId: string;
  readonly customerId: string;
  readonly performerId: string;
  readonly scope: string;
  readonly responsePriceMinor: number;
  readonly responseCompletionAt: string;
  readonly responseMessage: string;
  readonly amountMinor: number;
  readonly currency: AgreementDto['currency'];
  readonly completionTargetAt: string;
  readonly status: AgreementDto['status'];
  readonly customerConfirmedAt: string | null;
  readonly performerConfirmedAt: string | null;
  readonly completionSubmittedAt: string | null;
  readonly completedAt: string | null;
  readonly cancelledAt: string | null;
  readonly cancellationReason: string | null;
  readonly paymentDealId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly statusEvents: readonly StatusEventDto[];
}

export function mapStatusEventDto(dto: StatusEventDto): StatusEventDto {
  return StatusEventDtoSchema.parse(dto);
}

export function mapAgreementDto(dto: AgreementDto): AgreementEntityView {
  return {
    id: dto.id,
    reference: dto.reference,
    taskId: dto.taskId,
    responseId: dto.responseId,
    customerId: dto.customerId,
    performerId: dto.performerId,
    scope: dto.scope,
    responsePriceMinor: dto.responsePriceMinor,
    responseCompletionAt: dto.responseCompletionAt,
    responseMessage: dto.responseMessage,
    amountMinor: dto.amountMinor,
    currency: dto.currency,
    completionTargetAt: dto.completionTargetAt,
    status: dto.status,
    customerConfirmedAt: dto.customerConfirmedAt,
    performerConfirmedAt: dto.performerConfirmedAt,
    completionSubmittedAt: dto.completionSubmittedAt,
    completedAt: dto.completedAt,
    cancelledAt: dto.cancelledAt,
    cancellationReason: dto.cancellationReason,
    paymentDealId: dto.paymentDealId,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    statusEvents: dto.statusEvents.map(mapStatusEventDto),
  };
}

export function mapAgreementPageDto(
  dto: PaginatedDto<AgreementDto>,
): PaginatedDto<AgreementEntityView> {
  return {
    data: dto.data.map(mapAgreementDto),
    meta: dto.meta,
  };
}

function toQueryString(query: ListMyAgreementsQueryDto): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(query)) {
    const value: unknown = Reflect.get(query, key);
    if (typeof value === 'string' || typeof value === 'number') {
      params.set(key, String(value));
    }
  }
  const serialized = params.toString();
  return serialized.length === 0 ? '' : `?${serialized}`;
}

export class AgreementApi {
  constructor(private readonly http: IHttpClient) {}

  async get(agreementId: string): Promise<AgreementEntityView> {
    const id = agreementIdSchema.parse(agreementId);
    return mapAgreementDto(
      AgreementDtoSchema.parse(await this.http.get(`/agreements/${encodeURIComponent(id)}`)),
    );
  }

  async listMine(query: ListMyAgreementsQueryDto): Promise<PaginatedDto<AgreementEntityView>> {
    const params = listMyAgreementsQuerySchema.parse(query);
    const payload = paginatedDtoSchema(AgreementDtoSchema).parse(
      await this.http.get(`/agreements/mine${toQueryString(params)}`),
    );
    return mapAgreementPageDto(payload);
  }

  async createFromResponse(responseId: string): Promise<AgreementEntityView> {
    const id = taskResponseIdSchema.parse(responseId);
    return mapAgreementDto(
      AgreementDtoSchema.parse(
        await this.http.post(`/responses/${encodeURIComponent(id)}/accept`, {}),
      ),
    );
  }

  async acceptResponse(responseId: string): Promise<AgreementEntityView> {
    return this.createFromResponse(responseId);
  }

  async confirm(agreementId: string): Promise<AgreementEntityView> {
    const id = agreementIdSchema.parse(agreementId);
    return mapAgreementDto(
      AgreementDtoSchema.parse(
        await this.http.post(`/agreements/${encodeURIComponent(id)}/confirm`, {}),
      ),
    );
  }

  async reject(
    agreementId: string,
    input: RejectAgreementRequestDto,
  ): Promise<AgreementEntityView> {
    const id = agreementIdSchema.parse(agreementId);
    const body = rejectAgreementSchema.parse(input);
    return mapAgreementDto(
      AgreementDtoSchema.parse(
        await this.http.post(`/agreements/${encodeURIComponent(id)}/reject`, body),
      ),
    );
  }

  async cancel(
    agreementId: string,
    input: CancelAgreementRequestDto,
  ): Promise<AgreementEntityView> {
    const id = agreementIdSchema.parse(agreementId);
    const body = cancelAgreementSchema.parse(input);
    return mapAgreementDto(
      AgreementDtoSchema.parse(
        await this.http.post(`/agreements/${encodeURIComponent(id)}/cancel`, body),
      ),
    );
  }
}

export const agreementApi = new AgreementApi(getWebHttpClient());
