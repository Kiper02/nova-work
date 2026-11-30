import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query, Req } from '@nestjs/common';
import {
  ApiBody,
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import {
  createBeneficiarySchema,
  createDealSchema,
  idempotencyKeySchema,
  splitDealSchema,
} from '@shared/schemas/payments.js';
import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import { PaymentApplicationError } from '../../../core/domain/Payment/exceptions/payment-application.error.js';
import { CreateDealUseCase } from '../../../core/use-cases/payment/create-deal.use-case.js';
import { GetDealStatusUseCase } from '../../../core/use-cases/payment/get-deal.use-case.js';
import { HoldDealUseCase } from '../../../core/use-cases/payment/hold-deal.use-case.js';
import { ListBeneficiariesUseCase } from '../../../core/use-cases/payment/list-beneficiaries.use-case.js';
import { PayoutDealUseCase } from '../../../core/use-cases/payment/payout-deal.use-case.js';
import { RegisterBeneficiaryUseCase } from '../../../core/use-cases/payment/register-beneficiary.use-case.js';
import { SplitDealUseCase } from '../../../core/use-cases/payment/split-deal.use-case.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT } from '../../../modules/tokens.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { FindAllBeneficiariesQueryDto } from '../dto/pagination/find-all-beneficiaries-query.dto.js';
import { BeneficiaryPaginatedResponseDto } from '../dto/payment/beneficiary-paginated-response.dto.js';
import { BeneficiaryDto } from '../dto/payment/beneficiary.dto.js';
import { CreateDealRequestDto } from '../dto/payment/create-deal-request.dto.js';
import { DealDto } from '../dto/payment/deal.dto.js';
import { IndividualBeneficiaryRequestDto } from '../dto/payment/individual-beneficiary-request.dto.js';
import { LegalEntityBeneficiaryRequestDto } from '../dto/payment/legal-entity-beneficiary-request.dto.js';
import { SelfEmployedBeneficiaryRequestDto } from '../dto/payment/self-employed-beneficiary-request.dto.js';
import { SoleProprietorBeneficiaryRequestDto } from '../dto/payment/sole-proprietor-beneficiary-request.dto.js';
import { SplitDealRequestDto } from '../dto/payment/split-deal-request.dto.js';
import { PaginationMapper } from '../../mappers/pagination.mapper.js';
import { PaymentMapper } from '../../mappers/payment.mapper.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

function idempotencyKeyOf(request: HttpRequestLike): string {
  const header = SessionHttpSupport.readHeader(request.headers, 'idempotency-key');
  if (header === null) {
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'Idempotency-Key' });
  }
  const parsed = idempotencyKeySchema.safeParse(header);
  if (!parsed.success) {
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'Idempotency-Key' });
  }
  return parsed.data;
}

@ApiTags('Payments')
@ApiCookieAuth('session-cookie')
@Controller('api/v1/payments')
export class PaymentsController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(RegisterBeneficiaryUseCase)
    private readonly registerBeneficiary: RegisterBeneficiaryUseCase,
    @Inject(ListBeneficiariesUseCase)
    private readonly listBeneficiariesUseCase: ListBeneficiariesUseCase,
    @Inject(CreateDealUseCase) private readonly createDealUseCase: CreateDealUseCase,
    @Inject(HoldDealUseCase) private readonly holdDealUseCase: HoldDealUseCase,
    @Inject(SplitDealUseCase) private readonly splitDealUseCase: SplitDealUseCase,
    @Inject(PayoutDealUseCase) private readonly payoutDealUseCase: PayoutDealUseCase,
    @Inject(GetDealStatusUseCase) private readonly getDealStatus: GetDealStatusUseCase,
  ) {}

  @Post('beneficiaries')
  @HttpCode(201)
  @ApiOperation({
    operationId: 'payments.createBeneficiary',
    summary: 'Register a beneficiary',
  })
  @ApiHeader({
    name: 'x-csrf-token',
    required: true,
    description: 'CSRF token returned by login/callback for WEB sessions',
  })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({
    description: 'Beneficiary requisites by subject type',
    schema: {
      oneOf: [
        { $ref: getSchemaPath(IndividualBeneficiaryRequestDto) },
        { $ref: getSchemaPath(SelfEmployedBeneficiaryRequestDto) },
        { $ref: getSchemaPath(SoleProprietorBeneficiaryRequestDto) },
        { $ref: getSchemaPath(LegalEntityBeneficiaryRequestDto) },
      ],
      discriminator: {
        propertyName: 'subjectType',
        mapping: {
          INDIVIDUAL: getSchemaPath(IndividualBeneficiaryRequestDto),
          SELF_EMPLOYED: getSchemaPath(SelfEmployedBeneficiaryRequestDto),
          SOLE_PROPRIETOR: getSchemaPath(SoleProprietorBeneficiaryRequestDto),
          LEGAL_ENTITY: getSchemaPath(LegalEntityBeneficiaryRequestDto),
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Beneficiary registered', type: BeneficiaryDto })
  @ApiErrorResponses([401, 403, 409, 422, 503, 500])
  async createBeneficiary(
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const userId = await this.currentUser(request);
    const parsed = createBeneficiarySchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new PaymentApplicationError('PAYMENTS.INVALID_REQUISITES', {
        field: issue === undefined ? 'requisites' : String(issue.path[0] ?? 'requisites'),
      });
    }
    const beneficiary = await this.registerBeneficiary.execute(
      PaymentMapper.toRegisterBeneficiaryInput(
        userId,
        parsed.data,
        PaymentMapper.toCorrelationId(request),
      ),
    );
    return PaymentMapper.toBeneficiaryResponse(beneficiary);
  }

  @Get('beneficiaries')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'payments.listBeneficiaries',
    summary: 'List current user beneficiaries',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, default: 1, minimum: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, default: 20, minimum: 1, maximum: 100 })
  @ApiResponse({
    status: 200,
    description: 'Beneficiaries',
    type: BeneficiaryPaginatedResponseDto,
  })
  @ApiErrorResponses([401, 403, 422, 500])
  async listBeneficiaries(
    @Req() request: HttpRequestLike,
    @Query() query: FindAllBeneficiariesQueryDto,
  ): Promise<JsonValue> {
    const userId = await this.currentUser(request);
    const pagination = PaginationMapper.toParams(query);
    const result = await this.listBeneficiariesUseCase.execute(
      PaymentMapper.toListBeneficiariesInput(userId, pagination),
    );
    return PaymentMapper.toBeneficiaryPaginatedResponse(result);
  }

  @Post('deals')
  @HttpCode(201)
  @ApiOperation({ operationId: 'payments.createDeal', summary: 'Create a payment deal' })
  @ApiHeader({
    name: 'x-csrf-token',
    required: true,
    description: 'CSRF token returned by login/callback for WEB sessions',
  })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: CreateDealRequestDto })
  @ApiResponse({ status: 201, description: 'Deal created', type: DealDto })
  @ApiErrorResponses([401, 403, 409, 422, 500])
  async createDeal(@Body() body: unknown, @Req() request: HttpRequestLike): Promise<JsonValue> {
    const userId = await this.currentUser(request);
    const parsed = createDealSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', {
        field: issue === undefined ? 'amountMinor' : String(issue.path[0] ?? 'amountMinor'),
      });
    }
    const deal = await this.createDealUseCase.execute(
      PaymentMapper.toCreateDealInput(userId, parsed.data, PaymentMapper.toCorrelationId(request)),
    );
    return PaymentMapper.toDealResponse(deal);
  }

  @Post('deals/:dealId/hold')
  @HttpCode(200)
  @ApiOperation({ operationId: 'payments.holdDeal', summary: 'Hold funds for a deal' })
  @ApiParam({ name: 'dealId', type: String, format: 'uuid', description: 'Deal id' })
  @ApiHeader({
    name: 'idempotency-key',
    required: true,
    description: 'Idempotency key for the payment operation',
  })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ schema: { type: 'object', additionalProperties: true } })
  @ApiResponse({ status: 200, description: 'Deal held', type: DealDto })
  @ApiErrorResponses([401, 403, 409, 422, 503, 500])
  async holdDeal(
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
    @Param('dealId') dealIdParam: string,
  ): Promise<JsonValue> {
    const dealId = PaymentMapper.toRouteParam(request, 'dealId', dealIdParam);
    const userId = await this.currentUser(request);
    const key = idempotencyKeyOf(request);
    const deal = await this.holdDealUseCase.execute(
      PaymentMapper.toHoldDealInput(
        userId,
        dealId,
        key,
        PaymentMapper.toCorrelationId(request),
        PaymentMapper.toPayload(body),
      ),
    );
    return PaymentMapper.toDealResponse(deal);
  }

  @Post('deals/:dealId/split')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'payments.splitDeal',
    summary: 'Split held funds between beneficiaries',
  })
  @ApiParam({ name: 'dealId', type: String, format: 'uuid', description: 'Deal id' })
  @ApiHeader({ name: 'idempotency-key', required: true })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: SplitDealRequestDto })
  @ApiResponse({ status: 200, description: 'Deal split', type: DealDto })
  @ApiErrorResponses([401, 403, 409, 422, 503, 500])
  async splitDeal(
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
    @Param('dealId') dealIdParam: string,
  ): Promise<JsonValue> {
    const dealId = PaymentMapper.toRouteParam(request, 'dealId', dealIdParam);
    const userId = await this.currentUser(request);
    const key = idempotencyKeyOf(request);
    const parsed = splitDealSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new PaymentApplicationError('PAYMENTS.INVALID_AMOUNT', {
        field: issue === undefined ? 'splits' : String(issue.path[0] ?? 'splits'),
      });
    }
    const splits = await this.splitDealUseCase.execute(
      PaymentMapper.toSplitDealInput(
        userId,
        dealId,
        key,
        PaymentMapper.toCorrelationId(request),
        parsed.data,
        PaymentMapper.toPayload(body),
      ),
    );
    const view = await this.getDealStatus.execute(
      PaymentMapper.toGetDealStatusInput(userId, dealId),
    );
    return PaymentMapper.toDealResponse(view.deal, splits);
  }

  @Post('deals/:dealId/payout')
  @HttpCode(200)
  @ApiOperation({ operationId: 'payments.payoutDeal', summary: 'Payout split funds' })
  @ApiParam({ name: 'dealId', type: String, format: 'uuid', description: 'Deal id' })
  @ApiHeader({ name: 'idempotency-key', required: true })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ schema: { type: 'object', additionalProperties: true } })
  @ApiResponse({ status: 200, description: 'Deal paid out', type: DealDto })
  @ApiErrorResponses([401, 403, 409, 422, 503, 500])
  async payoutDeal(
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
    @Param('dealId') dealIdParam: string,
  ): Promise<JsonValue> {
    const dealId = PaymentMapper.toRouteParam(request, 'dealId', dealIdParam);
    const userId = await this.currentUser(request);
    const key = idempotencyKeyOf(request);
    const deal = await this.payoutDealUseCase.execute(
      PaymentMapper.toPayoutDealInput(
        userId,
        dealId,
        key,
        PaymentMapper.toCorrelationId(request),
        PaymentMapper.toPayload(body),
      ),
    );
    return PaymentMapper.toDealResponse(deal);
  }

  @Get('deals/:dealId')
  @HttpCode(200)
  @ApiOperation({ operationId: 'payments.getDeal', summary: 'Get deal status' })
  @ApiParam({ name: 'dealId', type: String, format: 'uuid', description: 'Deal id' })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Deal', type: DealDto })
  @ApiErrorResponses([401, 403, 404, 500])
  async getDeal(
    @Req() request: HttpRequestLike,
    @Param('dealId') dealIdParam: string,
  ): Promise<JsonValue> {
    const dealId = PaymentMapper.toRouteParam(request, 'dealId', dealIdParam);
    const userId = await this.currentUser(request);
    const view = await this.getDealStatus.execute(
      PaymentMapper.toGetDealStatusInput(userId, dealId),
    );
    return PaymentMapper.toDealResponse(view.deal, view.splits);
  }

  private async currentUser(request: HttpRequestLike): Promise<string> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    return session.userId;
  }
}
