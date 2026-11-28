import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../Domain/Shared/Exceptions/ApplicationError.js';
import type { SessionLocale } from '../../Domain/Session/ValueObjects/DeviceContext.js';
import { createExternalIdentity } from '../../Domain/Auth/Entities/ExternalIdentity.js';
import { createSession, type Session } from '../../Domain/Session/Entities/Session.js';
import type { OAuthProviderPort } from '../../Ports/OAuthProviderPort.js';
import type { SessionStorePort } from '../../Ports/SessionStorePort.js';
import type { OAuthStateStorePort } from '../../Ports/OAuthStateStorePort.js';
import type { ExternalIdentityRepositoryPort } from '../../Ports/ExternalIdentityRepositoryPort.js';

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

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export class OAuthSignInUseCase {
  constructor(private readonly dependencies: OAuthSignInDependencies) {}

  async execute(input: OAuthSignInInput): Promise<OAuthSignInResult> {
    const provider = this.dependencies.providers.get(input.provider);
    if (provider === undefined) {
      throw new ApplicationError('AUTH.OAUTH_PROVIDER_UNAVAILABLE', { provider: input.provider });
    }

    const state = this.dependencies.stateStore.consume(input.provider, input.state);
    const profile = await provider.exchangeCode(input.code, state.redirectUri);
    if (profile.provider !== input.provider) {
      throw new ApplicationError('AUTH.OAUTH_INVALID_STATE', { reason: 'provider-mismatch' });
    }

    let identity = await this.dependencies.externalIdentities.findByProviderAccount(
      input.provider,
      profile.providerAccountId,
    );

    let user: OAuthUser | null = null;
    if (identity !== null) {
      user = await this.dependencies.users.findById(identity.userId);
    }

    if (user === null && profile.email !== undefined) {
      user = await this.dependencies.users.findByEmail(normalizeEmail(profile.email));
    }

    if (user === null) {
      if (profile.email === undefined) {
        throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
          field: 'email',
          reason: 'oauth-email-required',
        });
      }
      user = {
        id: randomUUID(),
        email: normalizeEmail(profile.email),
        locale: profile.locale ?? input.requestedLocale,
      };
      await this.dependencies.users.save(user);
    }

    if (identity === null) {
      identity = createExternalIdentity({
        id: randomUUID(),
        userId: user.id,
        provider: input.provider,
        providerAccountId: profile.providerAccountId,
      });
      await this.dependencies.externalIdentities.save(identity);
    }

    const now = Date.now();
    const session = createSession({
      sessionId: randomUUID(),
      userId: user.id,
      expiresAt: new Date(now + input.sessionTtlSeconds * 1000).toISOString(),
      locale: user.locale,
      device: {
        ip: input.ip,
        userAgent: input.userAgent,
        clientType: input.clientType,
        locale: user.locale,
      },
      createdAt: new Date(now).toISOString(),
    });
    await this.dependencies.sessionStore.save(session);

    return {
      user,
      session,
      linkedIdentityId: identity.id,
    };
  }
}
