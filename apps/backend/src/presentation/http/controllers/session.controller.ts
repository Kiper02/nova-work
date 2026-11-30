import type { Response } from 'express';
import { Controller, Delete, Get, HttpCode, Inject, Param, Query, Req, Res } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import { ListSessionsUseCase } from '../../../core/use-cases/session/list-sessions.use-case.js';
import { RevokeSessionUseCase } from '../../../core/use-cases/session/revoke-session.use-case.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT } from '../../../modules/tokens.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { ListSessionsQueryDto } from '../dto/pagination/list-sessions-query.dto.js';
import { PublicSessionPaginatedResponseDto } from '../dto/session/public-session-paginated-response.dto.js';
import { PaginationMapper } from '../../mappers/pagination.mapper.js';
import { SessionMapper } from '../../mappers/session.mapper.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

@ApiTags('Sessions')
@ApiCookieAuth('session-cookie')
@Controller('api/v1/auth/sessions')
export class SessionsController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(ListSessionsUseCase) private readonly listSessions: ListSessionsUseCase,
    @Inject(RevokeSessionUseCase) private readonly revokeSession: RevokeSessionUseCase,
  ) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({
    operationId: 'sessions.list',
    summary: 'List active sessions for current user',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, default: 1, minimum: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, default: 20, minimum: 1, maximum: 100 })
  @ApiResponse({
    status: 200,
    description: 'Active sessions',
    type: PublicSessionPaginatedResponseDto,
  })
  @ApiErrorResponses([401, 403, 422, 500])
  async list(
    @Req() request: HttpRequestLike,
    @Query() query: ListSessionsQueryDto,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const pagination = PaginationMapper.toParams(query);
    const result = await this.listSessions.execute(SessionMapper.toListInput(session, pagination));
    return SessionMapper.toPaginatedResponse(result);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'sessions.revoke',
    summary: 'Revoke a session owned by current user',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid', description: 'Session id to revoke' })
  @ApiHeader({
    name: 'x-csrf-token',
    required: true,
    description: 'CSRF token returned by login/callback for WEB sessions',
  })
  @ApiResponse({ status: 204, description: 'Session revoked' })
  @ApiErrorResponses([401, 403, 404, 500])
  async revoke(
    @Req() request: HttpRequestLike,
    @Param('id') id: string,
    @Res() response: Response,
  ): Promise<void> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const publicSessionId = SessionMapper.toPublicSessionId(request, id);
    await this.revokeSession.execute(SessionMapper.toRevokeInput(session, publicSessionId));
    response.status(204).send();
  }
}
