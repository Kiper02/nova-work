import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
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
import { TASK_RESPONSE_STATUSES } from '@shared/constants/index.js';
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import { CreateAgreementFromResponseUseCase } from '../../../core/use-cases/agreement/create-agreement-from-response.use-case.js';
import { ListMyResponsesUseCase } from '../../../core/use-cases/task-response/list-my-responses.use-case.js';
import { ListTaskResponsesUseCase } from '../../../core/use-cases/task-response/list-task-responses.use-case.js';
import { RejectTaskResponseUseCase } from '../../../core/use-cases/task-response/reject-task-response.use-case.js';
import { SubmitTaskResponseUseCase } from '../../../core/use-cases/task-response/submit-task-response.use-case.js';
import { UpdateTaskResponseUseCase } from '../../../core/use-cases/task-response/update-task-response.use-case.js';
import { WithdrawTaskResponseUseCase } from '../../../core/use-cases/task-response/withdraw-task-response.use-case.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT } from '../../../modules/tokens.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { AgreementResponseDto } from '../dto/agreement/agreement-response.dto.js';
import { ListMyResponsesQueryDto } from '../dto/task-response/list-my-responses-query.dto.js';
import { ListTaskResponsesQueryDto } from '../dto/task-response/list-task-responses-query.dto.js';
import { SubmitTaskResponseDto } from '../dto/task-response/submit-task-response.dto.js';
import { TaskResponsePaginatedResponseDto } from '../dto/task-response/task-response-paginated-response.dto.js';
import { TaskResponseResponseDto } from '../dto/task-response/task-response-response.dto.js';
import { UpdateTaskResponseDto } from '../dto/task-response/update-task-response.dto.js';
import { AgreementMapper } from '../../mappers/agreement.mapper.js';
import { TaskResponseMapper } from '../../mappers/task-response.mapper.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

@ApiTags('Task Responses')
@ApiCookieAuth('session-cookie')
@Controller('api/v1')
export class TaskResponseController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(SubmitTaskResponseUseCase)
    private readonly submitTaskResponseUseCase: SubmitTaskResponseUseCase,
    @Inject(ListTaskResponsesUseCase)
    private readonly listTaskResponsesUseCase: ListTaskResponsesUseCase,
    @Inject(ListMyResponsesUseCase)
    private readonly listMyResponsesUseCase: ListMyResponsesUseCase,
    @Inject(UpdateTaskResponseUseCase)
    private readonly updateTaskResponseUseCase: UpdateTaskResponseUseCase,
    @Inject(WithdrawTaskResponseUseCase)
    private readonly withdrawTaskResponseUseCase: WithdrawTaskResponseUseCase,
    @Inject(RejectTaskResponseUseCase)
    private readonly rejectTaskResponseUseCase: RejectTaskResponseUseCase,
    @Inject(CreateAgreementFromResponseUseCase)
    private readonly createAgreementFromResponseUseCase: CreateAgreementFromResponseUseCase,
  ) {}

  @Post('tasks/:taskId/responses')
  @HttpCode(201)
  @ApiOperation({ operationId: 'taskResponses.submit', summary: 'Submit a task response' })
  @ApiParam({ name: 'taskId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: SubmitTaskResponseDto })
  @ApiResponse({ status: 201, description: 'Response submitted', type: TaskResponseResponseDto })
  @ApiErrorResponses([400, 401, 403, 404, 409, 500])
  async submit(
    @Param('taskId') taskId: string,
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.submitTaskResponseUseCase.execute(
      TaskResponseMapper.toSubmitInput(taskId, session.userId, body, request),
    );
    return TaskResponseMapper.toResponse(result);
  }

  @Get('tasks/:taskId/responses')
  @HttpCode(200)
  @ApiOperation({ operationId: 'taskResponses.list', summary: 'List responses to my task' })
  @ApiParam({ name: 'taskId', type: String, format: 'uuid' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: TASK_RESPONSE_STATUSES })
  @ApiResponse({
    status: 200,
    description: 'Task responses',
    type: TaskResponsePaginatedResponseDto,
  })
  @ApiErrorResponses([401, 403, 404, 422, 500])
  async list(
    @Param('taskId') taskId: string,
    @Query() query: ListTaskResponsesQueryDto,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.listTaskResponsesUseCase.execute(
      TaskResponseMapper.toListInput(taskId, session.userId, query),
    );
    return TaskResponseMapper.toPaginatedResponse(result);
  }

  @Get('responses/mine')
  @HttpCode(200)
  @ApiOperation({ operationId: 'taskResponses.listMine', summary: 'List my responses' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: TASK_RESPONSE_STATUSES })
  @ApiResponse({
    status: 200,
    description: 'My responses',
    type: TaskResponsePaginatedResponseDto,
  })
  @ApiErrorResponses([401, 422, 500])
  async listMine(
    @Query() query: ListMyResponsesQueryDto,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.listMyResponsesUseCase.execute(
      TaskResponseMapper.toListMineInput(session.userId, query),
    );
    return TaskResponseMapper.toMyPaginatedResponse(result);
  }

  @Patch('responses/:responseId')
  @HttpCode(200)
  @ApiOperation({ operationId: 'taskResponses.update', summary: 'Update my active response' })
  @ApiParam({ name: 'responseId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: UpdateTaskResponseDto })
  @ApiResponse({ status: 200, description: 'Response updated', type: TaskResponseResponseDto })
  @ApiErrorResponses([400, 401, 403, 404, 409, 422, 500])
  async update(
    @Param('responseId') responseId: string,
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.updateTaskResponseUseCase.execute(
      TaskResponseMapper.toUpdateInput(responseId, session.userId, body, request),
    );
    return TaskResponseMapper.toResponse(result);
  }

  @Post('responses/:responseId/withdraw')
  @HttpCode(200)
  @ApiOperation({ operationId: 'taskResponses.withdraw', summary: 'Withdraw my active response' })
  @ApiParam({ name: 'responseId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Response withdrawn', type: TaskResponseResponseDto })
  @ApiErrorResponses([401, 403, 404, 409, 500])
  async withdraw(
    @Param('responseId') responseId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.withdrawTaskResponseUseCase.execute({
      responseId,
      performerId: session.userId,
      correlationId: TaskResponseMapper.toCorrelationId(request),
    });
    return TaskResponseMapper.toResponse(result);
  }

  @Post('responses/:responseId/reject')
  @HttpCode(200)
  @ApiOperation({ operationId: 'taskResponses.reject', summary: 'Reject an active response' })
  @ApiParam({ name: 'responseId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Response rejected', type: TaskResponseResponseDto })
  @ApiErrorResponses([401, 403, 404, 409, 500])
  async reject(
    @Param('responseId') responseId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.rejectTaskResponseUseCase.execute({
      responseId,
      ownerId: session.userId,
      correlationId: TaskResponseMapper.toCorrelationId(request),
    });
    return TaskResponseMapper.toResponse(result);
  }

  @Post('responses/:responseId/accept')
  @HttpCode(201)
  @ApiOperation({
    operationId: 'taskResponses.accept',
    summary: 'Accept a response and create an agreement',
  })
  @ApiParam({ name: 'responseId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 201, description: 'Agreement created', type: AgreementResponseDto })
  @ApiErrorResponses([401, 403, 404, 409, 500])
  async accept(
    @Param('responseId') responseId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.createAgreementFromResponseUseCase.execute(
      AgreementMapper.toAcceptInput(responseId, session.userId, request),
    );
    return AgreementMapper.toResponse(result);
  }
}
