import type { HttpClientRequestOptions, IHttpClient } from '@shared/contracts/http-client.port';
import type {
  CreateDealRequestDto,
  DealDto,
  DealSplitDto,
  PaymentDealStatus,
  SplitDealRequestDto,
} from '@shared/dto/payments';
import { createDealSchema, idempotencyKeySchema, splitDealSchema } from '@shared/schemas/payments';
import { getWebHttpClient } from '../../../shared/api/client';

export interface DealSplitEntityView {
  readonly id: string;
  readonly dealId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly status: string;
}

export interface DealEntityView {
  readonly id: string;
  readonly userId: string;
  readonly nominalAccountId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly netPayoutMinor: number;
  readonly status: PaymentDealStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly splits: readonly DealSplitEntityView[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mapSplit(value: unknown): DealSplitEntityView {
  if (!isRecord(value)) {
    throw new Error('Invalid deal split DTO');
  }
  return {
    id: String(value['id']),
    dealId: String(value['dealId']),
    beneficiaryId: String(value['beneficiaryId']),
    amountMinor: Number(value['amountMinor']),
    status: String(value['status']),
  };
}

export function mapDealDto(value: unknown): DealEntityView {
  if (!isRecord(value)) {
    throw new Error('Invalid deal DTO');
  }
  const splits = Array.isArray(value['splits']) ? value['splits'].map(mapSplit) : [];
  return {
    id: String(value['id']),
    userId: String(value['userId']),
    nominalAccountId: String(value['nominalAccountId']),
    amountMinor: Number(value['amountMinor']),
    currency: String(value['currency']),
    platformFeeMinor: Number(value['platformFeeMinor']),
    netPayoutMinor: Number(value['netPayoutMinor']),
    status: value['status'] as PaymentDealStatus,
    createdAt: String(value['createdAt']),
    updatedAt: String(value['updatedAt']),
    splits,
  };
}

export function isDealEntityView(value: unknown): value is DealEntityView {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['status'] === 'string' &&
    Array.isArray(value['splits'])
  );
}

export class DealApi {
  constructor(private readonly http: IHttpClient) {}

  async create(input: CreateDealRequestDto): Promise<DealEntityView> {
    const body = createDealSchema.parse(input);
    return mapDealDto(await this.http.post('/payments/deals', body));
  }

  async hold(dealId: string, idempotencyKey: string): Promise<DealEntityView> {
    return mapDealDto(
      await this.http.post(
        `/payments/deals/${encodeURIComponent(dealId)}`,
        {},
        this.options(idempotencyKey),
      ),
    );
  }

  async split(
    dealId: string,
    idempotencyKey: string,
    input: SplitDealRequestDto,
  ): Promise<DealEntityView> {
    const body = splitDealSchema.parse(input);
    return mapDealDto(
      await this.http.post(
        `/payments/deals/${encodeURIComponent(dealId)}/split`,
        body,
        this.options(idempotencyKey),
      ),
    );
  }

  async payout(dealId: string, idempotencyKey: string): Promise<DealEntityView> {
    return mapDealDto(
      await this.http.post(
        `/payments/deals/${encodeURIComponent(dealId)}/payout`,
        {},
        this.options(idempotencyKey),
      ),
    );
  }

  async get(dealId: string): Promise<DealEntityView> {
    return mapDealDto(await this.http.get(`/payments/deals/${encodeURIComponent(dealId)}`));
  }

  private options(idempotencyKey: string): HttpClientRequestOptions {
    return { idempotencyKey: idempotencyKeySchema.parse(idempotencyKey) };
  }
}

export const dealApi = new DealApi(getWebHttpClient());

export type { DealDto, DealSplitDto };
