import type { Response } from 'express';
import { Controller, Get, HttpCode, Inject, Param, Req, Res } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { OAuthProviderPort } from '../../../core/ports/oauth-provider.port.js';
import { OAuthSignInUseCase } from '../../../core/use-cases/auth/oauth-sign-in.use-case.js';
import type { OAuthStateStorePort } from '../../../core/ports/oauth-state-store.port.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT, OAUTH_PROVIDERS, OAUTH_STATE_STORE } from '../../../modules/tokens.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { OAuthCallbackResponseDto } from '../dto/oauth/oauth-callback-response.dto.js';
import { OAuthStartResponseDto } from '../dto/oauth/oauth-start-response.dto.js';
import { OAuthMapper } from '../../mappers/oauth.mapper.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

@ApiTags('OAuth')
@Controller('api/v1/auth/oauth/:provider')
export class OAuthController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(OAuthSignInUseCase) private readonly useCase: OAuthSignInUseCase,
    @Inject(OAUTH_PROVIDERS) private readonly providers: ReadonlyMap<string, OAuthProviderPort>,
    @Inject(OAUTH_STATE_STORE) private readonly stateStore: OAuthStateStorePort,
  ) {}

  @Get('start')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'oauth.start',
    summary: 'Start OAuth authorization flow',
  })
  @ApiParam({
    name: 'provider',
    type: String,
    enum: ['provider-a', 'provider-b'],
    description: 'OAuth provider name',
  })
  @ApiQuery({
    name: 'redirectUri',
    required: false,
    type: String,
    format: 'uri',
    description: 'Optional redirect URI override',
  })
  @ApiResponse({ status: 200, description: 'Authorization URL', type: OAuthStartResponseDto })
  @ApiErrorResponses([400, 422, 503, 500])
  async start(
    @Req() request: HttpRequestLike,
    @Param('provider') providerName: string,
  ): Promise<unknown> {
    const provider = this.providers.get(OAuthMapper.toProviderName(providerName));
    if (provider === undefined) {
      throw new ApplicationError('AUTH.OAUTH_PROVIDER_UNAVAILABLE', { provider: providerName });
    }
    const input = OAuthMapper.toStartInput(
      providerName,
      OAuthMapper.toRedirectUri(request, providerName, this.context.config),
    );
    const state = this.stateStore.issue(input.provider, input.redirectUri);
    const authorizationUrl = provider.buildAuthorizationUrl({
      state: state.state,
      redirectUri: input.redirectUri,
    });
    return {
      provider: input.provider,
      authorizationUrl,
      state: state.state,
    };
  }

  @Get('callback')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'oauth.callback',
    summary: 'Complete OAuth authorization flow',
  })
  @ApiParam({
    name: 'provider',
    type: String,
    enum: ['provider-a', 'provider-b'],
    description: 'OAuth provider name',
  })
  @ApiQuery({ name: 'code', type: String, required: true })
  @ApiQuery({ name: 'state', type: String, required: true })
  @ApiQuery({
    name: 'clientType',
    type: String,
    enum: ['WEB', 'MOBILE'],
    required: false,
  })
  @ApiHeader({ name: 'x-client-type', required: false })
  @ApiResponse({
    status: 200,
    description: 'Authenticated',
    type: OAuthCallbackResponseDto,
    headers: {
      'set-cookie': { description: 'Session cookie for WEB clients', schema: { type: 'string' } },
    },
  })
  @ApiErrorResponses([400, 401, 422, 503, 500])
  async callback(
    @Req() request: HttpRequestLike,
    @Param('provider') providerName: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const provider = OAuthMapper.toProviderName(providerName);
    const result = await this.useCase.execute(
      OAuthMapper.toSignInInput(request, provider, this.context.config.SESSION_TTL_SECONDS),
    );
    const body = OAuthMapper.toResponse(result);
    if (result.session.clientType === 'WEB') {
      SessionHttpSupport.setSessionCookie(response, this.context.config, result.session.sessionId);
    }
    return body;
  }
}
