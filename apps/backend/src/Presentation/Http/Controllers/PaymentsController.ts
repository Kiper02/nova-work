import { randomUUID } from 'node:crypto';
import type { JsonValue } from '../../../Core/Domain/Shared/Enums/ErrorCode.js';
import { isJsonValue } from '../../../Core/Domain/Shared/Enums/ErrorCode.js';
import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { AppContext } from '../../../Modules/AppContext.js';
import type { HttpRequestLike, RouteHandler, RouteResult } from '../RouteRegistry.js';
import {
  createBeneficiarySchema,
  createDealSchema,
  idempotencyKeySchema,
  splitDealSchema,
} from '@shared/schemas/payments.js';
import type {
  BeneficiaryDto,
  BeneficiaryRequisites,
  DealDto,
  DealSplitDto,
} from '@shared/dto/payments.js';
import type { Beneficiary } from '../../../Core/Domain/Beneficiary/Entities/Beneficiary.js';
import type { PaymentDeal } from '../../../Core/Domain/PaymentDeal/Entities/PaymentDeal.js';
import type { DealSplit } from '../../../Core/Domain/PaymentDeal/Entities/DealSplit.js';
import { PaymentApplicationError } from '../../../Core/Domain/PaymentDeal/Exceptions/PaymentError.js';
import { RegisterBeneficiaryUseCase } from '../../../Core/UseCases/Beneficiary/RegisterBeneficiaryUseCase.js';
import { ListBeneficiariesUseCase } from '../../../Core/UseCases/Beneficiary/ListBeneficiariesUseCase.js';
import { CreateDealUseCase } from '../../../Core/UseCases/PaymentDeal/CreateDealUseCase.js';
import { HoldDealUseCase } from '../../../Core/UseCases/PaymentDeal/HoldDealUseCase.js';
import { SplitDealUseCase } from '../../../Core/UseCases/PaymentDeal/SplitDealUseCase.js';
import { PayoutDealUseCase } from '../../../Core/UseCases/PaymentDeal/PayoutDealUseCase.js';
import { GetDealStatusUseCase } from '../../../Core/UseCases/PaymentDeal/GetDealStatusUseCase.js';
import { requireSessionResolver, type SessionResolver } from '../Guards/PaymentSessionResolver.js';

export interface PaymentsControllerDependencies {
  readonly registerBeneficiary: RegisterBeneficiaryUseCase;
  readonly listBeneficiaries: ListBeneficiariesUseCase;
  readonly createDeal: CreateDealUseCase;
  readonly holdDeal: HoldDealUseCase;
  readonly splitDeal: SplitDealUseCase;
  readonly payoutDeal: PayoutDealUseCase;
  readonly getDealStatus: GetDealStatusUseCase;
}

interface DynamicRoute {
  readonly pattern: RegExp;
  readonly handle: (
    dealId: string,
    request: HttpRequestLike,
    userId: string,
  ) => Promise<RouteResult>;
}

function asJson(value: unknown): JsonValue {
  if (isJsonValue(value)) {
    return value;
  }
  throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'response' });
}

function correlationIdOf(request: HttpRequestLike): string {
  return request.headers['x-correlation-id'] ?? randomUUID();
}

function payloadOf(body: unknown): JsonValue {
  return isJsonValue(body) ? body : null;
}

function requisitesOf(value: BeneficiaryRequisites): Readonly<Record<string, string>> {
  return Object.entries(value).reduce<Record<string, string>>((result, [key, entry]) => {
    result[key] = entry;
    return result;
  }, {});
}

function idempotencyKeyOf(request: HttpRequestLike): string {
  const header =
    request.headers['idempotency-key'] ??
    request.headers['Idempotency-Key'] ??
    request.headers['idempotency_key'];
  const parsed = idempotencyKeySchema.safeParse(header);
  if (!parsed.success) {
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'Idempotency-Key' });
  }
  return parsed.data;
}

function beneficiaryDto(beneficiary: Beneficiary): BeneficiaryDto {
  const account = beneficiary.requisites['accountNumber'] ?? '';
  const holder = beneficiary.requisites['fullName'] ?? beneficiary.requisites['legalName'] ?? '';
  return {
    id: beneficiary.id,
    userId: beneficiary.userId,
    subjectType: beneficiary.subjectType,
    verificationStatus: beneficiary.verificationStatus,
    providerExternalId: beneficiary.providerExternalId,
    requisiteSummary: {
      holder,
      accountMask: `****${account.slice(-4)}`,
      bankName: beneficiary.requisites['bankName'] ?? '',
    },
    createdAt: beneficiary.createdAt,
    updatedAt: beneficiary.updatedAt,
  };
}

function dealDto(deal: PaymentDeal, splits: readonly DealSplit[] = []): DealDto {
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

export class PaymentsController {
  private readonly dependencies: PaymentsControllerDependencies;
  private readonly sessionResolver: SessionResolver;
  private context: AppContext | null = null;

  constructor(
    dependencies: PaymentsControllerDependencies,
    sessionResolver: SessionResolver = requireSessionResolver,
  ) {
    this.dependencies = dependencies;
    this.sessionResolver = sessionResolver;
  }

  register(context: AppContext): void {
    this.context = context;
    context.routes.register('POST', '/api/v1/payments/beneficiaries', (request) =>
      this.createBeneficiary(request),
    );
    context.routes.register('GET', '/api/v1/payments/beneficiaries', (request) =>
      this.listBeneficiaries(request),
    );
    context.routes.register('POST', '/api/v1/payments/deals', (request) =>
      this.createDeal(request),
    );
  }

  matchDynamic(method: string, path: string): RouteHandler | null {
    if (this.context === null) {
      return null;
    }
    const normalizedMethod = method.toUpperCase();
    for (const route of this.dynamicRoutes()) {
      const match = route.pattern.exec(path);
      if (match === null || route.method !== normalizedMethod) {
        continue;
      }
      const dealId = match[1] ?? '';
      return (request) =>
        this.currentUser(request).then((userId) => route.handle(dealId, request, userId));
    }
    return null;
  }

  private dynamicRoutes(): readonly (DynamicRoute & { readonly method: string })[] {
    return [
      {
        method: 'POST',
        pattern: /^\/api\/v1\/payments\/deals\/([^/]+)\/hold$/,
        handle: (dealId, request, userId) => this.holdDeal(dealId, request, userId),
      },
      {
        method: 'POST',
        pattern: /^\/api\/v1\/payments\/deals\/([^/]+)\/split$/,
        handle: (dealId, request, userId) => this.splitDeal(dealId, request, userId),
      },
      {
        method: 'POST',
        pattern: /^\/api\/v1\/payments\/deals\/([^/]+)\/payout$/,
        handle: (dealId, request, userId) => this.payoutDeal(dealId, request, userId),
      },
      {
        method: 'GET',
        pattern: /^\/api\/v1\/payments\/deals\/([^/]+)$/,
        handle: (dealId, _request, userId) => this.getDealStatus(dealId, userId),
      },
    ];
  }

  private async currentUser(request: HttpRequestLike): Promise<string> {
    const context = this.context;
    if (context === null) {
      throw new ApplicationError('AUTH.SESSION_EXPIRED', { field: 'context' });
    }
    const session = await this.sessionResolver(context, request);
    return session.userId;
  }

  private async createBeneficiary(request: HttpRequestLike): Promise<RouteResult> {
    const userId = await this.currentUser(request);
    const parsed = createBeneficiarySchema.safeParse(request.body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new PaymentApplicationError('PAYMENTS.INVALID_REQUISITES', {
        field: issue === undefined ? 'requisites' : String(issue.path[0] ?? 'requisites'),
      });
    }
    const input = parsed.data;
    const beneficiary = await this.dependencies.registerBeneficiary.execute({
      userId,
      subjectType: input.subjectType,
      requisites: requisitesOf(input.requisites),
      ...(input.providerExternalId === undefined
        ? {}
        : { providerExternalId: input.providerExternalId }),
      correlationId: correlationIdOf(request),
    });
    return { status: 201, body: asJson(beneficiaryDto(beneficiary)) };
  }

  private async listBeneficiaries(request: HttpRequestLike): Promise<RouteResult> {
    const userId = await this.currentUser(request);
    const beneficiaries = await this.dependencies.listBeneficiaries.execute(userId);
    return { status: 200, body: asJson(beneficiaries.map(beneficiaryDto)) };
  }

  private async createDeal(request: HttpRequestLike): Promise<RouteResult> {
    const userId = await this.currentUser(request);
    const parsed = createDealSchema.safeParse(request.body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', {
        field: issue === undefined ? 'amountMinor' : String(issue.path[0] ?? 'amountMinor'),
      });
    }
    const deal = await this.dependencies.createDeal.execute({
      userId,
      ...parsed.data,
      correlationId: correlationIdOf(request),
    });
    return { status: 201, body: asJson(dealDto(deal)) };
  }

  private async holdDeal(
    dealId: string,
    request: HttpRequestLike,
    userId: string,
  ): Promise<RouteResult> {
    const key = idempotencyKeyOf(request);
    const deal = await this.dependencies.holdDeal.execute({
      userId,
      dealId,
      idempotencyKey: key,
      correlationId: correlationIdOf(request),
      payload: payloadOf(request.body),
    });
    return { status: 200, body: asJson(dealDto(deal)) };
  }

  private async splitDeal(
    dealId: string,
    request: HttpRequestLike,
    userId: string,
  ): Promise<RouteResult> {
    const key = idempotencyKeyOf(request);
    const parsed = splitDealSchema.safeParse(request.body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new PaymentApplicationError('PAYMENTS.INVALID_AMOUNT', {
        field: issue === undefined ? 'splits' : String(issue.path[0] ?? 'splits'),
      });
    }
    const splits = await this.dependencies.splitDeal.execute({
      userId,
      dealId,
      idempotencyKey: key,
      correlationId: correlationIdOf(request),
      splits: parsed.data.splits,
      payload: payloadOf(request.body),
    });
    const view = await this.dependencies.getDealStatus.execute(userId, dealId);
    return { status: 200, body: asJson(dealDto(view.deal, splits)) };
  }

  private async payoutDeal(
    dealId: string,
    request: HttpRequestLike,
    userId: string,
  ): Promise<RouteResult> {
    const key = idempotencyKeyOf(request);
    const deal = await this.dependencies.payoutDeal.execute({
      userId,
      dealId,
      idempotencyKey: key,
      correlationId: correlationIdOf(request),
      payload: payloadOf(request.body),
    });
    return { status: 200, body: asJson(dealDto(deal)) };
  }

  private async getDealStatus(dealId: string, userId: string): Promise<RouteResult> {
    const view = await this.dependencies.getDealStatus.execute(userId, dealId);
    return { status: 200, body: asJson(dealDto(view.deal, view.splits)) };
  }
}
