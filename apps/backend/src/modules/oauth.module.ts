import { Module } from '@nestjs/common';
import type { OAuthProviderPort } from '../core/ports/oauth-provider.port.js';
import { OAuthSignInUseCase } from '../core/use-cases/auth/oauth-sign-in.use-case.js';
import { ProviderAOAuthAdapter } from '../infrastructure/adapters/oauth/provider-a.adapter.js';
import { ProviderBOAuthAdapter } from '../infrastructure/adapters/oauth/provider-b.adapter.js';
import { InMemoryOAuthStateStore } from '../infrastructure/adapters/oauth/in-memory-oauth-state-store.adapter.js';
import type { OAuthStateStorePort } from '../core/ports/oauth-state-store.port.js';
import { InMemoryExternalIdentityRepository } from '../infrastructure/adapters/database/repositories/external-identity.repository.js';
import { OAuthUserRepositoryAdapter } from '../infrastructure/adapters/database/repositories/oauth-user.repository.js';
import { OAuthController } from '../presentation/http/controllers/oauth.controller.js';
import {
  CONFIG,
  EXTERNAL_IDENTITIES,
  OAUTH_PROVIDERS,
  OAUTH_STATE_STORE,
  OAUTH_USERS,
  SESSION_STORE,
  USERS,
} from './tokens.js';

@Module({
  controllers: [OAuthController],
  providers: [
    {
      provide: OAUTH_PROVIDERS,
      inject: [CONFIG],
      useFactory: (config: {
        readonly OAUTH_PROVIDER_A_CLIENT_ID: string;
        readonly OAUTH_PROVIDER_B_CLIENT_ID: string;
      }): ReadonlyMap<string, OAuthProviderPort> => {
        const providerA = new ProviderAOAuthAdapter({
          clientId: config.OAUTH_PROVIDER_A_CLIENT_ID,
        });
        const providerB = new ProviderBOAuthAdapter({
          clientId: config.OAUTH_PROVIDER_B_CLIENT_ID,
        });
        return new Map<string, OAuthProviderPort>([
          [providerA.provider, providerA],
          [providerB.provider, providerB],
        ]);
      },
    },
    { provide: OAUTH_STATE_STORE, useFactory: () => new InMemoryOAuthStateStore() },
    {
      provide: EXTERNAL_IDENTITIES,
      useFactory: () => new InMemoryExternalIdentityRepository(),
    },
    {
      provide: OAUTH_USERS,
      inject: [USERS],
      useFactory: (users: ConstructorParameters<typeof OAuthUserRepositoryAdapter>[0]) =>
        new OAuthUserRepositoryAdapter(users),
    },
    {
      provide: OAuthSignInUseCase,
      inject: [OAUTH_PROVIDERS, OAUTH_STATE_STORE, EXTERNAL_IDENTITIES, OAUTH_USERS, SESSION_STORE],
      useFactory: (
        providers: ReadonlyMap<string, OAuthProviderPort>,
        stateStore: OAuthStateStorePort,
        externalIdentities: ConstructorParameters<
          typeof OAuthSignInUseCase
        >[0]['externalIdentities'],
        users: ConstructorParameters<typeof OAuthSignInUseCase>[0]['users'],
        sessionStore: ConstructorParameters<typeof OAuthSignInUseCase>[0]['sessionStore'],
      ) =>
        new OAuthSignInUseCase({
          providers,
          stateStore,
          externalIdentities,
          users,
          sessionStore,
        }),
    },
  ],
  exports: [
    OAUTH_PROVIDERS,
    OAUTH_STATE_STORE,
    EXTERNAL_IDENTITIES,
    OAUTH_USERS,
    OAuthSignInUseCase,
  ],
})
export class OAuthModule {}
