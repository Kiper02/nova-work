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
} from '@nestjs/swagger';
import { AGREEMENT_STATUSES } from '@shared/constants/index.js';
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import { AcceptCompletionUseCase } from '../../../core/use-cases/agreement/accept-completion.use-case.js';
import { CancelAgreementUseCase } from '../../../core/use-cases/agreement/cancel-agreement.use-case.js';
import { ConfirmAgreementUseCase } from '../../../core/use-cases/agreement/confirm-agreement.use-case.js';
import { GetAgreementDetailUseCase } from '../../../core/use-cases/agreement/get-agreement-detail.use-case.js';
import { ListMyAgreementsUseCase } from '../../../core/use-cases/agreement/list-my-agreements.use-case.js';
import { RejectAgreementUseCase } from '../../../core/use-cases/agreement/reject-agreement.use-case.js';
import { SubmitCompletionUseCase } from '../../../core/use-cases/agreement/submit-completion.use-case.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT } from '../../../modules/tokens.js';
import { AgreementMapper } from '../../mappers/agreement.mapper.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { AgreementPaginatedResponseDto } from '../dto/agreement/agreement-paginated-response.dto.js';
import { AgreementResponseDto } from '../dto/agreement/agreement-response.dto.js';
import { CancelAgreementDto } from '../dto/agreement/cancel-agreement.dto.js';
import { ListMyAgreementsQueryDto } from '../dto/agreement/list-my-agreements-query.dto.js';
import { RejectAgreementDto } from '../dto/agreement/reject-agreement.dto.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

@ApiTags('Agreements')
@ApiCookieAuth('session-cookie')
@Controller('api/v1')
export class AgreementController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(GetAgreementDetailUseCase)
    private readonly getAgreementDetailUseCase: GetAgreementDetailUseCase,
    @Inject(ListMyAgreementsUseCase)
    private readonly listMyAgreementsUseCase: ListMyAgreementsUseCase,
    @Inject(ConfirmAgreementUseCase)
    private readonly confirmAgreementUseCase: ConfirmAgreementUseCase,
    @Inject(RejectAgreementUseCase)
    private readonly rejectAgreementUseCase: RejectAgreementUseCase,
    @Inject(CancelAgreementUseCase)
    private readonly cancelAgreementUseCase: CancelAgreementUseCase,
    @Inject(SubmitCompletionUseCase)
    private readonly submitCompletionUseCase: SubmitCompletionUseCase,
    @Inject(AcceptCompletionUseCase)
    private readonly acceptCompletionUseCase: AcceptCompletionUseCase,
  ) {}

  @Get('agreements/mine')
  @HttpCode(200)
  @ApiOperation({ operationId: 'agreements.listMine', summary: 'List my agreements' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: AGREEMENT_STATUSES })
  @ApiResponse({
    status: 200,
    description: 'My agreements',
    type: AgreementPaginatedResponseDto,
  })
  @ApiErrorResponses([401, 422, 500])
  async listMine(
    @Query() query: ListMyAgreementsQueryDto,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.listMyAgreementsUseCase.execute(
      AgreementMapper.toListMineInput(session.userId, query),
    );
    return AgreementMapper.toMyPaginatedResponse(result);
  }

  @Get('agreements/:agreementId')
  @HttpCode(200)
  @ApiOperation({ operationId: 'agreements.get', summary: 'Get agreement details' })
  @ApiParam({ name: 'agreementId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Agreement details', type: AgreementResponseDto })
  @ApiErrorResponses([401, 403, 404, 500])
  async get(
    @Param('agreementId') agreementId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.getAgreementDetailUseCase.execute({
      agreementId,
      userId: session.userId,
    });
    return AgreementMapper.toResponse(result);
  }

  @Post('agreements/:agreementId/confirm')
  @HttpCode(200)
  @ApiOperation({ operationId: 'agreements.confirm', summary: 'Confirm agreement terms' })
  @ApiParam({ name: 'agreementId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Agreement confirmed', type: AgreementResponseDto })
  @ApiErrorResponses([401, 403, 404, 409, 500])
  async confirm(
    @Param('agreementId') agreementId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.confirmAgreementUseCase.execute(
      AgreementMapper.toConfirmInput(agreementId, session.userId, request),
    );
    return AgreementMapper.toResponse(result);
  }

  @Post('agreements/:agreementId/reject')
  @HttpCode(200)
  @ApiOperation({ operationId: 'agreements.reject', summary: 'Reject pending agreement terms' })
  @ApiParam({ name: 'agreementId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: RejectAgreementDto })
  @ApiResponse({ status: 200, description: 'Agreement rejected', type: AgreementResponseDto })
  @ApiErrorResponses([400, 401, 403, 404, 409, 500])
  async reject(
    @Param('agreementId') agreementId: string,
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.rejectAgreementUseCase.execute(
      AgreementMapper.toRejectInput(agreementId, session.userId, body, request),
    );
    return AgreementMapper.toResponse(result);
  }

  @Post('agreements/:agreementId/cancel')
  @HttpCode(200)
  @ApiOperation({ operationId: 'agreements.cancel', summary: 'Cancel an agreement' })
  @ApiParam({ name: 'agreementId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: CancelAgreementDto })
  @ApiResponse({ status: 200, description: 'Agreement cancelled', type: AgreementResponseDto })
  @ApiErrorResponses([400, 401, 403, 404, 409, 500])
  async cancel(
    @Param('agreementId') agreementId: string,
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.cancelAgreementUseCase.execute(
      AgreementMapper.toCancelInput(agreementId, session.userId, body, request),
    );
    return AgreementMapper.toResponse(result);
  }

  @Post('agreements/:agreementId/completion/accept')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'agreements.acceptCompletion',
    summary: 'Accept submitted completion',
  })
  @ApiParam({ name: 'agreementId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Agreement completed', type: AgreementResponseDto })
  @ApiErrorResponses([401, 403, 404, 409, 500])
  async acceptCompletion(
    @Param('agreementId') agreementId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.acceptCompletionUseCase.execute(
      AgreementMapper.toAcceptCompletionInput(agreementId, session.userId, request),
    );
    return AgreementMapper.toResponse(result);
  }

  @Post('agreements/:agreementId/completion')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'agreements.submitCompletion',
    summary: 'Submit completed work',
  })
  @ApiParam({ name: 'agreementId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Completion submitted', type: AgreementResponseDto })
  @ApiErrorResponses([401, 403, 404, 409, 500])
  async submitCompletion(
    @Param('agreementId') agreementId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.submitCompletionUseCase.execute(
      AgreementMapper.toCompletionInput(agreementId, session.userId, request),
    );
    return AgreementMapper.toResponse(result);
  }
}
