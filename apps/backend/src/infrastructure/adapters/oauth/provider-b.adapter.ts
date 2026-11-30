import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { OAuthProviderPort } from '../../../core/ports/oauth-provider.port.js';
import type {
  OAuthAuthorizationRequest,
  OAuthProviderProfile,
} from '../../../core/ports/oauth-provider.port.types.js';

interface ProviderBConfig {
  readonly clientId: string;
  readonly authorizationBaseUrl?: string;
}

function decodeProfile(code: string, provider: string): OAuthProviderProfile | null {
  const prefix = `${provider}:`;
  if (!code.startsWith(prefix)) {
    return null;
  }
  const encoded = code.slice(prefix.length);
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as unknown;
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    const providerAccountId = Reflect.get(parsed, 'providerAccountId');
    if (typeof providerAccountId !== 'string' || providerAccountId.length === 0) {
      return null;
    }
    const email = Reflect.get(parsed, 'email');
    const emailVerified = Reflect.get(parsed, 'emailVerified');
    const locale = Reflect.get(parsed, 'locale');
    return {
      provider,
      providerAccountId,
      email: typeof email === 'string' ? email : undefined,
      emailVerified: emailVerified === true,
      locale: locale === 'RU' || locale === 'EN' ? locale : undefined,
    };
  } catch {
    return null;
  }
}

export class ProviderBOAuthAdapter implements OAuthProviderPort {
  readonly provider = 'provider-b';
  private readonly clientId: string;
  private readonly authorizationBaseUrl: string;

  constructor(config: ProviderBConfig) {
    this.clientId = config.clientId;
    this.authorizationBaseUrl =
      config.authorizationBaseUrl ?? 'https://provider-b.example/oauth/authorize';
  }

  buildAuthorizationUrl(request: OAuthAuthorizationRequest): string {
    const url = new URL(this.authorizationBaseUrl);
    url.searchParams.set('client_id', this.clientId);
    url.searchParams.set('redirect_uri', request.redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', request.state);
    url.searchParams.set('scope', 'openid email profile');
    return url.toString();
  }

  async exchangeCode(code: string): Promise<OAuthProviderProfile> {
    const profile = decodeProfile(code, this.provider);
    if (profile === null) {
      throw new ApplicationError('AUTH.OAUTH_INVALID_STATE', {
        reason: 'invalid-code',
        provider: this.provider,
      });
    }
    return profile;
  }
}
