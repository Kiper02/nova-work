import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import type { ClientType, SessionLocale } from '../../core/domain/Session/value-objects/device-context.js';
import type {
  OAuthSignInInput,
  OAuthSignInResult,
} from '../../core/use-cases/auth/oauth-sign-in.use-case.types.js';
import type { HttpRequestLike } from '../http/request.js';
import { requestUrl } from '../http/request.js';
import { SessionHttpSupport } from '../http/session-http.support.js';
import type { OAuthCallbackBody, OAuthStartInput } from './oauth.mapper.types.js';

export type { OAuthCallbackBody, OAuthStartInput } from './oauth.mapper.types.js';

interface RedirectUriConfig {
  readonly OAUTH_PROVIDER_A_REDIRECT_URI: string;
  readonly OAUTH_PROVIDER_B_REDIRECT_URI: string;
}

export class OAuthMapper {
  static toProviderName(providerName: string): string {
    if (providerName === undefined || providerName.length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'provider',
        reason: 'missing',
      });
    }
    return providerName;
  }

  static toQueryValue(url: string, key: string): string | undefined {
    const query = url.split('?')[1];
    if (query === undefined) {
      return undefined;
    }
    const params = new URLSearchParams(query);
    const value = params.get(key);
    return value === null ? undefined : value;
  }

  static toRedirectUri(
    request: HttpRequestLike,
    providerName: string,
    config: RedirectUriConfig,
  ): string {
    return (
      OAuthMapper.toQueryValue(requestUrl(request), 'redirectUri') ??
      (providerName === 'provider-a'
        ? config.OAUTH_PROVIDER_A_REDIRECT_URI
        : config.OAUTH_PROVIDER_B_REDIRECT_URI)
    );
  }

  static toStartInput(provider: string, redirectUri: string): OAuthStartInput {
    return { provider, redirectUri };
  }

  static toSignInInput(
    request: HttpRequestLike,
    provider: string,
    sessionTtlSeconds: number,
  ): OAuthSignInInput {
    const code = OAuthMapper.toQueryValue(requestUrl(request), 'code');
    const state = OAuthMapper.toQueryValue(requestUrl(request), 'state');
    if (code === undefined || state === undefined) {
      throw new ApplicationError('AUTH.OAUTH_INVALID_STATE', { reason: 'missing-code-or-state' });
    }
    return {
      provider,
      code,
      state,
      clientType: OAuthMapper.toClientType(request),
      ip: OAuthMapper.toIp(request),
      userAgent: OAuthMapper.toUserAgent(request),
      requestedLocale: OAuthMapper.toLocale(request),
      sessionTtlSeconds,
    };
  }

  static toResponse(result: OAuthSignInResult): OAuthCallbackBody {
    return {
      user: result.user,
      session: {
        expiresAt: result.session.expiresAt,
        clientType: result.session.clientType,
        ...(result.session.clientType === 'WEB'
          ? { csrfToken: SessionHttpSupport.csrfTokenForSession(result.session) }
          : { id: result.session.sessionId }),
      },
      linkedIdentityId: result.linkedIdentityId,
    };
  }

  private static toClientType(request: HttpRequestLike): ClientType {
    const query = OAuthMapper.toQueryValue(requestUrl(request), 'clientType');
    if (query === 'WEB' || query === 'MOBILE') {
      return query;
    }
    const header = SessionHttpSupport.readHeader(request.headers, 'x-client-type');
    if (header === 'WEB' || header === 'MOBILE') {
      return header;
    }
    return 'WEB';
  }

  private static toIp(request: HttpRequestLike): string {
    const forwarded = SessionHttpSupport.readHeader(request.headers, 'x-forwarded-for');
    return forwarded === null ? 'unknown' : forwarded.split(',')[0]?.trim() || 'unknown';
  }

  private static toUserAgent(request: HttpRequestLike): string {
    return SessionHttpSupport.readHeader(request.headers, 'user-agent') ?? 'unknown';
  }

  private static toLocale(request: HttpRequestLike): SessionLocale {
    const header = request.headers['accept-language'];
    const raw = typeof header === 'string' ? header : undefined;
    return raw?.toLowerCase().includes('ru') ? 'RU' : 'EN';
  }
}
