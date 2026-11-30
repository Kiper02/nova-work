import { randomUUID } from 'node:crypto';
import { BeneficiaryListDtoSchema } from '@shared/schemas/payments.js';
import type {
  CreateBeneficiarySchemaInput,
  CreateDealSchemaInput,
  SplitDealSchemaInput,
} from '@shared/schemas/payments.js';
import type { BeneficiaryRequisites as BeneficiaryRequisitesDto } from '@shared/dto/payments.js';
import type { BeneficiaryDto, DealDto, DealSplitDto } from '@shared/dto/payments.js';
import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import { isJsonValue, type JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import type { PaginatedResult } from '../../core/domain/Shared/value-objects/paginated-result.js';
import type { PaginationParams } from '../../core/domain/Shared/value-objects/pagination-params.js';
import type { Beneficiary } from '../../core/domain/Payment/entities/beneficiary.entity.js';
import type { PaymentDeal } from '../../core/domain/Payment/entities/payment-deal.entity.js';
import type { DealSplit } from '../../core/domain/Payment/entities/deal-split.entity.js';
import type { CreateDealInput } from '../../core/use-cases/payment/create-deal.use-case.types.js';
import type { GetDealStatusCommand } from '../../core/use-cases/payment/get-deal.use-case.types.js';
import type { HoldDealInput } from '../../core/use-cases/payment/hold-deal.use-case.types.js';
import type { ListBeneficiariesCommand } from '../../core/use-cases/payment/list-beneficiaries.use-case.types.js';
import type { PayoutDealInput } from '../../core/use-cases/payment/payout-deal.use-case.types.js';
import type { RegisterBeneficiaryInput } from '../../core/use-cases/payment/register-beneficiary.use-case.types.js';
import type { SplitDealInput } from '../../core/use-cases/payment/split-deal.use-case.types.js';
import type { HttpRequestLike } from '../http/request.js';
import { requestUrl } from '../http/request.js';
import { SessionHttpSupport } from '../http/session-http.support.js';
import { PaginationFormatter } from '../utils/pagination-formatter.js';
import { HttpMapper } from './http.mapper.js';

const RESPONSE_BODY_OPTIONS = { code: 'SYSTEM.VALIDATION_FAILED', field: 'response' } as const;

export class PaymentMapper {
  static toRegisterBeneficiaryInput(
    userId: string,
    data: CreateBeneficiarySchemaInput,
    correlationId: string,
  ): RegisterBeneficiaryInput {
    return {
      userId,
      subjectType: data.subjectType,
      requisites: PaymentMapper.toRequisitesMap(data.requisites),
      ...(data.providerExternalId === undefined
        ? {}
        : { providerExternalId: data.providerExternalId }),
      correlationId,
    };
  }

  static toListBeneficiariesInput(
    userId: string,
    pagination: PaginationParams,
  ): ListBeneficiariesCommand {
    return { userId, pagination };
  }

  static toCreateDealInput(
    userId: string,
    data: CreateDealSchemaInput,
    correlationId: string,
  ): CreateDealInput {
    return {
      userId,
      beneficiaryId: data.beneficiaryId,
      amountMinor: data.amountMinor,
      currency: data.currency,
      platformFeeMinor: data.platformFeeMinor,
      correlationId,
    };
  }

  static toHoldDealInput(
    userId: string,
    dealId: string,
    idempotencyKey: string,
    correlationId: string,
    payload: JsonValue,
  ): HoldDealInput {
    return { userId, dealId, idempotencyKey, correlationId, payload };
  }

  static toSplitDealInput(
    userId: string,
    dealId: string,
    idempotencyKey: string,
    correlationId: string,
    data: SplitDealSchemaInput,
    payload: JsonValue,
  ): SplitDealInput {
    return {
      userId,
      dealId,
      splits: data.splits,
      idempotencyKey,
      correlationId,
      payload,
    };
  }

  static toPayoutDealInput(
    userId: string,
    dealId: string,
    idempotencyKey: string,
    correlationId: string,
    payload: JsonValue,
  ): PayoutDealInput {
    return { userId, dealId, idempotencyKey, correlationId, payload };
  }

  static toGetDealStatusInput(userId: string, dealId: string): GetDealStatusCommand {
    return { userId, dealId };
  }

  static toCorrelationId(request: HttpRequestLike): string {
    return SessionHttpSupport.readHeader(request.headers, 'x-correlation-id') ?? randomUUID();
  }

  static toPayload(body: unknown): JsonValue {
    return isJsonValue(body) ? body : null;
  }

  static toRouteParam(request: HttpRequestLike, name: string, fromParam?: string): string {
    if (fromParam !== undefined && fromParam.length > 0) {
      return fromParam;
    }
    const fromParams = request.params?.[name];
    if (fromParams !== undefined && fromParams.length > 0) {
      return fromParams;
    }
    const pathname = requestUrl(request).split('?')[0] ?? '';
    const segments = pathname.split('/').filter((segment) => segment.length > 0);
    const index = segments.indexOf(name === 'dealId' ? 'deals' : name);
    const value = index < 0 ? undefined : segments[index + 1];
    if (value === undefined || value.length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: name, reason: 'missing' });
    }
    return decodeURIComponent(value);
  }

  static toRequisitesMap(value: BeneficiaryRequisitesDto): Readonly<Record<string, string>> {
    return Object.entries(value).reduce<Record<string, string>>((result, [key, entry]) => {
      result[key] = entry;
      return result;
    }, {});
  }

  static toBeneficiaryDto(beneficiary: Beneficiary): BeneficiaryDto {
    return {
      id: beneficiary.id,
      userId: beneficiary.userId,
      subjectType: beneficiary.subjectType,
      verificationStatus: beneficiary.verificationStatus,
      providerExternalId: beneficiary.providerExternalId,
      requisiteSummary: {
        holder: beneficiary.holderName(),
        accountMask: beneficiary.maskedAccountNumber(),
        bankName: beneficiary.bankName(),
      },
      createdAt: beneficiary.createdAt,
      updatedAt: beneficiary.updatedAt,
    };
  }

  static toDealDto(deal: PaymentDeal, splits: readonly DealSplit[] = []): DealDto {
    const splitDtos: readonly DealSplitDto[] = splits.map((split) => ({
      id: split.id,
      dealId: split.dealId,
      beneficiaryId: split.beneficiaryId,
      amountMinor: split.amountMinor,
      status: split.status,
    }));
    return {
      id: deal.id,
      userId: deal.userId,
      nominalAccountId: deal.nominalAccountId,
      amountMinor: deal.amountMinor,
      currency: deal.currency,
      platformFeeMinor: deal.platformFeeMinor,
      netPayoutMinor: deal.netPayoutMinor,
      status: deal.status,
      createdAt: deal.createdAt,
      updatedAt: deal.updatedAt,
      splits: splitDtos,
    };
  }

  static toBeneficiaryResponse(beneficiary: Beneficiary): JsonValue {
    return HttpMapper.toJsonBody(
      PaymentMapper.toBeneficiaryDto(beneficiary),
      RESPONSE_BODY_OPTIONS,
    );
  }

  static toBeneficiaryListResponse(beneficiaries: readonly Beneficiary[]): JsonValue {
    return HttpMapper.toJsonBody(
      beneficiaries.map((beneficiary) => PaymentMapper.toBeneficiaryDto(beneficiary)),
      RESPONSE_BODY_OPTIONS,
    );
  }

  static toBeneficiaryPaginatedResponse(result: PaginatedResult<Beneficiary>): JsonValue {
    const formatted = PaginationFormatter.format(result, PaymentMapper.toBeneficiaryDto);
    return HttpMapper.toJsonBody(
      {
        data: BeneficiaryListDtoSchema.parse(formatted.data),
        meta: formatted.meta,
      },
      RESPONSE_BODY_OPTIONS,
    );
  }

  static toDealResponse(deal: PaymentDeal, splits: readonly DealSplit[] = []): JsonValue {
    return HttpMapper.toJsonBody(PaymentMapper.toDealDto(deal, splits), RESPONSE_BODY_OPTIONS);
  }
}
