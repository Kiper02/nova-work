export interface OAuthProviderProfile {
  readonly provider: string;
  readonly providerAccountId: string;
  readonly email: string | undefined;
  readonly emailVerified: boolean;
  readonly locale: 'EN' | 'RU' | undefined;
}

export interface OAuthAuthorizationRequest {
  readonly state: string;
  readonly redirectUri: string;
}

export interface OAuthProviderPort {
  readonly provider: string;
  buildAuthorizationUrl(request: OAuthAuthorizationRequest): string;
  exchangeCode(code: string, redirectUri: string): Promise<OAuthProviderProfile>;
}
