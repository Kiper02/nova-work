import type { AppContext, BackendModule } from './AppContext.js';
import type { OAuthProviderPort } from '../Core/Ports/OAuthProviderPort.js';
import {
  InMemoryOAuthStateStore,
  type OAuthStateStorePort,
} from '../Infrastructure/Gateways/OAuth/OAuthStateStore.js';
import { ProviderAOAuthAdapter } from '../Infrastructure/Gateways/OAuth/ProviderAAdapter.js';
import { ProviderBOAuthAdapter } from '../Infrastructure/Gateways/OAuth/ProviderBAdapter.js';
import {
  InMemoryExternalIdentityRepository,
  type ExternalIdentityRepositoryPort,
} from '../Infrastructure/Persistence/Repositories/ExternalIdentityRepository.js';
import {
  registerOAuthController,
  type OAuthControllerDependencies,
} from '../Presentation/Http/Controllers/OAuthController.js';
import type { OAuthUserRepositoryPort } from '../Core/UseCases/Auth/OAuthSignInUseCase.js';

export interface OAuthModuleOptions {
  readonly providers?: ReadonlyMap<string, OAuthProviderPort>;
  readonly stateStore?: OAuthStateStorePort;
  readonly externalIdentities?: ExternalIdentityRepositoryPort;
  readonly users?: OAuthUserRepositoryPort;
}

class InMemoryOAuthUserRepository implements OAuthUserRepositoryPort {
  private readonly byId = new Map<string, { id: string; email: string; locale: 'EN' | 'RU' }>();
  private readonly byEmail = new Map<string, string>();

  async findById(id: string): Promise<{ id: string; email: string; locale: 'EN' | 'RU' } | null> {
    return this.byId.get(id) ?? null;
  }

  async findByEmail(
    email: string,
  ): Promise<{ id: string; email: string; locale: 'EN' | 'RU' } | null> {
    const id = this.byEmail.get(email.trim().toLowerCase());
    if (id === undefined) {
      return null;
    }
    return this.byId.get(id) ?? null;
  }

  async save(user: { id: string; email: string; locale: 'EN' | 'RU' }): Promise<void> {
    const normalized = { ...user, email: user.email.trim().toLowerCase() };
    this.byId.set(normalized.id, normalized);
    this.byEmail.set(normalized.email, normalized.id);
  }
}

function buildDefaultProviders(context: AppContext): ReadonlyMap<string, OAuthProviderPort> {
  const providerA = new ProviderAOAuthAdapter({
    clientId: context.config.OAUTH_PROVIDER_A_CLIENT_ID,
  });
  const providerB = new ProviderBOAuthAdapter({
    clientId: context.config.OAUTH_PROVIDER_B_CLIENT_ID,
  });
  return new Map<string, OAuthProviderPort>([
    [providerA.provider, providerA],
    [providerB.provider, providerB],
  ]);
}

export function registerOAuthModule(context: AppContext, options: OAuthModuleOptions = {}): void {
  const dependencies: OAuthControllerDependencies = {
    providers: options.providers ?? buildDefaultProviders(context),
    stateStore: options.stateStore ?? new InMemoryOAuthStateStore(),
    externalIdentities: options.externalIdentities ?? new InMemoryExternalIdentityRepository(),
    users: options.users ?? new InMemoryOAuthUserRepository(),
  };
  registerOAuthController(context, dependencies);
}

export const oauthModule: BackendModule = {
  register: registerOAuthModule,
};
