import type { ExternalIdentity } from '../../../Core/Domain/Auth/Entities/ExternalIdentity.js';
import type { ExternalIdentityRepositoryPort } from '../../../Core/Ports/ExternalIdentityRepositoryPort.js';

export type { ExternalIdentityRepositoryPort } from '../../../Core/Ports/ExternalIdentityRepositoryPort.js';

function key(provider: string, providerAccountId: string): string {
  return `${provider}:${providerAccountId}`;
}

export class InMemoryExternalIdentityRepository implements ExternalIdentityRepositoryPort {
  private readonly byKey = new Map<string, ExternalIdentity>();

  async findByProviderAccount(
    provider: string,
    providerAccountId: string,
  ): Promise<ExternalIdentity | null> {
    return this.byKey.get(key(provider, providerAccountId)) ?? null;
  }

  async findByUserId(userId: string): Promise<readonly ExternalIdentity[]> {
    return [...this.byKey.values()].filter((identity) => identity.userId === userId);
  }

  async save(identity: ExternalIdentity): Promise<void> {
    this.byKey.set(key(identity.provider, identity.providerAccountId), identity);
  }
}
