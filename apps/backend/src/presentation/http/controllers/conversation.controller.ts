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
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import { ListAgreementMessagesUseCase } from '../../../core/use-cases/conversation/list-agreement-messages.use-case.js';
import { ListTaskMessagesUseCase } from '../../../core/use-cases/conversation/list-task-messages.use-case.js';
import { SendAgreementMessageUseCase } from '../../../core/use-cases/conversation/send-agreement-message.use-case.js';
import { SendTaskMessageUseCase } from '../../../core/use-cases/conversation/send-task-message.use-case.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT } from '../../../modules/tokens.js';
import { ConversationMapper } from '../../mappers/conversation.mapper.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { ConversationMessagePaginatedResponseDto } from '../dto/conversation/conversation-message-paginated-response.dto.js';
import { ConversationMessageResponseDto } from '../dto/conversation/conversation-message-response.dto.js';
import { ListMessagesQueryDto } from '../dto/conversation/list-messages-query.dto.js';
import { PostMessageDto } from '../dto/conversation/post-message.dto.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

@ApiTags('Conversations')
@ApiCookieAuth('session-cookie')
@Controller('api/v1')
export class ConversationController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(SendTaskMessageUseCase)
    private readonly sendTaskMessageUseCase: SendTaskMessageUseCase,
    @Inject(ListTaskMessagesUseCase)
    private readonly listTaskMessagesUseCase: ListTaskMessagesUseCase,
    @Inject(SendAgreementMessageUseCase)
    private readonly sendAgreementMessageUseCase: SendAgreementMessageUseCase,
    @Inject(ListAgreementMessagesUseCase)
    private readonly listAgreementMessagesUseCase: ListAgreementMessagesUseCase,
  ) {}

  @Get('conversations/tasks/:taskId/messages')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'conversations.listTaskMessages',
    summary: 'List messages in a task conversation',
  })
  @ApiParam({ name: 'taskId', type: String, format: 'uuid' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Task conversation messages',
    type: ConversationMessagePaginatedResponseDto,
  })
  @ApiErrorResponses([401, 403, 404, 422, 500])
  async listTaskMessages(
    @Param('taskId') taskId: string,
    @Query() query: ListMessagesQueryDto,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.listTaskMessagesUseCase.execute(
      ConversationMapper.toListTaskInput(taskId, session.userId, query),
    );
    return ConversationMapper.toPaginatedResponse(result);
  }

  @Post('conversations/tasks/:taskId/messages')
  @HttpCode(201)
  @ApiOperation({
    operationId: 'conversations.postTaskMessage',
    summary: 'Post a message in a task conversation',
  })
  @ApiParam({ name: 'taskId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: PostMessageDto })
  @ApiResponse({
    status: 201,
    description: 'Task message posted',
    type: ConversationMessageResponseDto,
  })
  @ApiErrorResponses([400, 401, 403, 404, 500])
  async postTaskMessage(
    @Param('taskId') taskId: string,
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.sendTaskMessageUseCase.execute(
      ConversationMapper.toSendTaskInput(taskId, session.userId, body, request),
    );
    return ConversationMapper.toResponse(result);
  }

  @Get('conversations/agreements/:agreementId/messages')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'conversations.listAgreementMessages',
    summary: 'List messages in an agreement conversation',
  })
  @ApiParam({ name: 'agreementId', type: String, format: 'uuid' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Agreement conversation messages',
    type: ConversationMessagePaginatedResponseDto,
  })
  @ApiErrorResponses([401, 403, 404, 422, 500])
  async listAgreementMessages(
    @Param('agreementId') agreementId: string,
    @Query() query: ListMessagesQueryDto,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.listAgreementMessagesUseCase.execute(
      ConversationMapper.toListAgreementInput(agreementId, session.userId, query),
    );
    return ConversationMapper.toPaginatedResponse(result);
  }

  @Post('conversations/agreements/:agreementId/messages')
  @HttpCode(201)
  @ApiOperation({
    operationId: 'conversations.postAgreementMessage',
    summary: 'Post a message in an agreement conversation',
  })
  @ApiParam({ name: 'agreementId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: PostMessageDto })
  @ApiResponse({
    status: 201,
    description: 'Agreement message posted',
    type: ConversationMessageResponseDto,
  })
  @ApiErrorResponses([400, 401, 403, 404, 409, 500])
  async postAgreementMessage(
    @Param('agreementId') agreementId: string,
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.sendAgreementMessageUseCase.execute(
      ConversationMapper.toSendAgreementInput(agreementId, session.userId, body, request),
    );
    return ConversationMapper.toResponse(result);
  }
}
