import type {
  OAuthAuthorizationRequest,
  OAuthProviderProfile,
} from './oauth-provider.port.types.js';

export abstract class OAuthProviderPort {
  abstract readonly provider: string;
  abstract buildAuthorizationUrl(request: OAuthAuthorizationRequest): string;
  abstract exchangeCode(code: string, redirectUri: string): Promise<OAuthProviderProfile>;
}
