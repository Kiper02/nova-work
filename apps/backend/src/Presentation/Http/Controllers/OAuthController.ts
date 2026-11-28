import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { AppContext } from '../../../Modules/AppContext.js';
import type { HttpRequestLike, RouteResult } from '../RouteRegistry.js';
import {
  OAuthSignInUseCase,
  type OAuthUserRepositoryPort,
} from '../../../Core/UseCases/Auth/OAuthSignInUseCase.js';
import type { OAuthProviderPort } from '../../../Core/Ports/OAuthProviderPort.js';
import type { OAuthStateStorePort } from '../../../Infrastructure/Gateways/OAuth/OAuthStateStore.js';
import type { ExternalIdentityRepositoryPort } from '../../../Infrastructure/Persistence/Repositories/ExternalIdentityRepository.js';

export interface OAuthControllerDependencies {
  readonly providers: ReadonlyMap<string, OAuthProviderPort>;
  readonly stateStore: OAuthStateStorePort;
  readonly externalIdentities: ExternalIdentityRepositoryPort;
  readonly users: OAuthUserRepositoryPort;
}

function getParam(request: HttpRequestLike, name: string): string {
  const value = request.params?.[name];
  if (value === undefined || value.length === 0) {
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: name, reason: 'missing' });
  }
  return value;
}

function getQuery(url: string, key: string): string | undefined {
  const query = url.split('?')[1];
  if (query === undefined) {
    return undefined;
  }
  const params = new URLSearchParams(query);
  const value = params.get(key);
  return value === null ? undefined : value;
}

function requestLocale(request: HttpRequestLike): 'EN' | 'RU' {
  const header = request.headers['accept-language'];
  const raw = typeof header === 'string' ? header : undefined;
  return raw?.toLowerCase().includes('ru') ? 'RU' : 'EN';
}

function requestIp(request: HttpRequestLike): string {
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return 'unknown';
}

function requestUserAgent(request: HttpRequestLike): string {
  const value = request.headers['user-agent'];
  return typeof value === 'string' && value.length > 0 ? value : 'unknown';
}

function resolveClientType(request: HttpRequestLike): 'WEB' | 'MOBILE' {
  const query = getQuery(request.url, 'clientType');
  if (query === 'WEB' || query === 'MOBILE') {
    return query;
  }
  const header = request.headers['x-client-type'];
  if (header === 'WEB' || header === 'MOBILE') {
    return header;
  }
  return 'WEB';
}

function cookieHeader(name: string, value: string, secure: boolean): string {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (secure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function registerOAuthController(
  context: AppContext,
  dependencies: OAuthControllerDependencies,
): void {
  const useCase = new OAuthSignInUseCase({
    providers: dependencies.providers,
    stateStore: dependencies.stateStore,
    externalIdentities: dependencies.externalIdentities,
    users: dependencies.users,
    sessionStore: context.sessionStore,
  });

  context.routes.register(
    'GET',
    '/api/v1/auth/oauth/:provider/start',
    async (request: HttpRequestLike): Promise<RouteResult> => {
      const providerName = getParam(request, 'provider');
      const provider = dependencies.providers.get(providerName);
      if (provider === undefined) {
        throw new ApplicationError('AUTH.OAUTH_PROVIDER_UNAVAILABLE', { provider: providerName });
      }
      const redirectUri =
        getQuery(request.url, 'redirectUri') ??
        (providerName === 'provider-a'
          ? context.config.OAUTH_PROVIDER_A_REDIRECT_URI
          : context.config.OAUTH_PROVIDER_B_REDIRECT_URI);
      const state = dependencies.stateStore.issue(providerName, redirectUri);
      const authorizationUrl = provider.buildAuthorizationUrl({
        state: state.state,
        redirectUri,
      });
      return {
        status: 200,
        body: {
          provider: providerName,
          authorizationUrl,
          state: state.state,
        },
      };
    },
  );

  context.routes.register(
    'GET',
    '/api/v1/auth/oauth/:provider/callback',
    async (request: HttpRequestLike): Promise<RouteResult> => {
      const providerName = getParam(request, 'provider');
      const code = getQuery(request.url, 'code');
      const state = getQuery(request.url, 'state');
      if (code === undefined || state === undefined) {
        throw new ApplicationError('AUTH.OAUTH_INVALID_STATE', { reason: 'missing-code-or-state' });
      }

      const clientType = resolveClientType(request);
      const result = await useCase.execute({
        provider: providerName,
        code,
        state,
        clientType,
        ip: requestIp(request),
        userAgent: requestUserAgent(request),
        requestedLocale: requestLocale(request),
        sessionTtlSeconds: context.config.SESSION_TTL_SECONDS,
      });

      const headers: Record<string, string> = {};
      const body: {
        user: { id: string; email: string; locale: 'EN' | 'RU' };
        session: { expiresAt: string; clientType: 'WEB' | 'MOBILE'; id?: string };
        linkedIdentityId: string;
      } = {
        user: result.user,
        session: {
          expiresAt: result.session.expiresAt,
          clientType,
        },
        linkedIdentityId: result.linkedIdentityId,
      };

      if (clientType === 'WEB') {
        headers['set-cookie'] = cookieHeader(
          context.config.SESSION_COOKIE_NAME,
          result.session.sessionId,
          context.config.COOKIE_SECURE,
        );
      } else {
        body.session.id = result.session.sessionId;
      }

      return { status: 200, body, headers };
    },
  );
}
