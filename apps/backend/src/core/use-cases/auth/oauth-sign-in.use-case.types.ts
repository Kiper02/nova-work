import type { SessionLocale } from '../../domain/Session/value-objects/device-context.js';
import type { Session } from '../../domain/Session/entities/session.entity.js';
import type { OAuthProviderPort } from '../../ports/oauth-provider.port.js';
import type { SessionStorePort } from '../../ports/session-store.port.js';
import type { OAuthStateStorePort } from '../../ports/oauth-state-store.port.js';
import type { ExternalIdentityRepositoryPort } from '../../ports/external-identity-repository.port.js';

export interface OAuthUser {
  readonly id: string;
  readonly email: string;
  readonly locale: SessionLocale;
}

export interface OAuthUserRepositoryPort {
  findById(id: string): Promise<OAuthUser | null>;
  findByEmail(email: string): Promise<OAuthUser | null>;
  save(user: OAuthUser): Promise<void>;
}

export interface OAuthSignInInput {
  readonly provider: string;
  readonly code: string;
  readonly state: string;
  readonly clientType: 'WEB' | 'MOBILE';
  readonly ip: string;
  readonly userAgent: string;
  readonly requestedLocale: SessionLocale;
  readonly sessionTtlSeconds: number;
}

export interface OAuthSignInResult {
  readonly user: OAuthUser;
  readonly session: Session;
  readonly linkedIdentityId: string;
}

export interface OAuthSignInDependencies {
  readonly providers: ReadonlyMap<string, OAuthProviderPort>;
  readonly stateStore: OAuthStateStorePort;
  readonly externalIdentities: ExternalIdentityRepositoryPort;
  readonly users: OAuthUserRepositoryPort;
  readonly sessionStore: SessionStorePort;
}
