import type { ClientType, SessionLocale } from '../../core/domain/Session/value-objects/device-context.js';

export interface OAuthStartInput {
  readonly provider: string;
  readonly redirectUri: string;
}

export interface OAuthCallbackBody {
  readonly user: {
    readonly id: string;
    readonly email: string;
    readonly locale: SessionLocale;
  };
  readonly session: {
    readonly expiresAt: string;
    readonly clientType: ClientType;
    readonly id?: string;
    readonly csrfToken?: string;
  };
  readonly linkedIdentityId: string;
}
