import type {
  CreateDealRequestDto,
  DealDto,
  DealSplitDto,
  PaymentDealStatus,
  SplitDealRequestDto,
} from '@shared/dto/payments.js';
import { toJsonLike, TypedHttpClient } from '../../../shared/api/typed-request.js';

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

export interface DealApi {
  create(input: CreateDealRequestDto): Promise<DealEntityView>;
  hold(dealId: string, idempotencyKey: string): Promise<DealEntityView>;
  split(
    dealId: string,
    idempotencyKey: string,
    input: SplitDealRequestDto,
  ): Promise<DealEntityView>;
  payout(dealId: string, idempotencyKey: string): Promise<DealEntityView>;
  get(dealId: string): Promise<DealEntityView>;
}

function idempotencyHeaders(key: string): Readonly<Record<string, string>> {
  return { 'idempotency-key': key };
}

export function createDealApi(http: TypedHttpClient): DealApi {
  return {
    async create(input: CreateDealRequestDto): Promise<DealEntityView> {
      return mapDealDto(await http.post('/payments/deals', toJsonLike(input)));
    },
    async hold(dealId: string, idempotencyKey: string): Promise<DealEntityView> {
      return mapDealDto(
        await http.post(`/payments/deals/${dealId}/hold`, {}, idempotencyHeaders(idempotencyKey)),
      );
    },
    async split(
      dealId: string,
      idempotencyKey: string,
      input: SplitDealRequestDto,
    ): Promise<DealEntityView> {
      return mapDealDto(
        await http.post(
          `/payments/deals/${dealId}/split`,
          toJsonLike(input),
          idempotencyHeaders(idempotencyKey),
        ),
      );
    },
    async payout(dealId: string, idempotencyKey: string): Promise<DealEntityView> {
      return mapDealDto(
        await http.post(`/payments/deals/${dealId}/payout`, {}, idempotencyHeaders(idempotencyKey)),
      );
    },
    async get(dealId: string): Promise<DealEntityView> {
      return mapDealDto(await http.get(`/payments/deals/${dealId}`));
    },
  };
}

export type { DealDto, DealSplitDto };
