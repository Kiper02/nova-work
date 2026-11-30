import type { ExternalIdentity } from '../domain/Auth/entities/external-identity.entity.js';

export abstract class ExternalIdentityRepositoryPort {
  abstract findByProviderAccount(
    provider: string,
    providerAccountId: string,
  ): Promise<ExternalIdentity | null>;
  abstract findByUserId(userId: string): Promise<readonly ExternalIdentity[]>;
  abstract save(identity: ExternalIdentity): Promise<void>;
}
