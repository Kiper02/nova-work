import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { ExternalIdentityEntityService } from '../../domain/Auth/entities/external-identity.entity.service.js';
import { SessionEntityService } from '../../domain/Session/entities/session.entity.service.js';
import type {
  OAuthUser,
  OAuthSignInInput,
  OAuthSignInResult,
  OAuthSignInDependencies,
} from './oauth-sign-in.use-case.types.js';

export type {
  OAuthUser,
  OAuthUserRepositoryPort,
  OAuthSignInInput,
  OAuthSignInResult,
  OAuthSignInDependencies,
} from './oauth-sign-in.use-case.types.js';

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
      identity = ExternalIdentityEntityService.createExternalIdentity({
        id: randomUUID(),
        userId: user.id,
        provider: input.provider,
        providerAccountId: profile.providerAccountId,
      });
      await this.dependencies.externalIdentities.save(identity);
    }

    const now = Date.now();
    const session = SessionEntityService.createSession({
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
