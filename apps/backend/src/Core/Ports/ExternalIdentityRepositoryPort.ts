import type { ExternalIdentity } from '../Domain/Auth/Entities/ExternalIdentity.js';

export interface ExternalIdentityRepositoryPort {
  findByProviderAccount(
    provider: string,
    providerAccountId: string,
  ): Promise<ExternalIdentity | null>;
  findByUserId(userId: string): Promise<readonly ExternalIdentity[]>;
  save(identity: ExternalIdentity): Promise<void>;
}
