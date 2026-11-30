export type { CreateExternalIdentityInput } from './external-identity.entity.types.js';
export { ExternalIdentityEntityService } from './external-identity.entity.service.js';

export class ExternalIdentity {
  readonly id: string;
  readonly userId: string;
  readonly provider: string;
  readonly providerAccountId: string;
  readonly linkedAt: string;

  constructor(input: {
    readonly id: string;
    readonly userId: string;
    readonly provider: string;
    readonly providerAccountId: string;
    readonly linkedAt?: string;
  }) {
    this.id = input.id;
    this.userId = input.userId;
    this.provider = input.provider;
    this.providerAccountId = input.providerAccountId;
    this.linkedAt = input.linkedAt ?? new Date().toISOString();
  }

  matchesProviderAccount(provider: string, providerAccountId: string): boolean {
    return this.provider === provider && this.providerAccountId === providerAccountId;
  }

  linkedTo(userId: string): boolean {
    return this.userId === userId;
  }

  withLinkedUser(userId: string): ExternalIdentity {
    return new ExternalIdentity({ ...this, userId });
  }
}
