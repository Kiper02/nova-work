export interface ExternalIdentity {
  readonly id: string;
  readonly userId: string;
  readonly provider: string;
  readonly providerAccountId: string;
  readonly linkedAt: string;
}

export interface CreateExternalIdentityInput {
  readonly id: string;
  readonly userId: string;
  readonly provider: string;
  readonly providerAccountId: string;
  readonly linkedAt?: string;
}

export function createExternalIdentity(input: CreateExternalIdentityInput): ExternalIdentity {
  return {
    id: input.id,
    userId: input.userId,
    provider: input.provider,
    providerAccountId: input.providerAccountId,
    linkedAt: input.linkedAt ?? new Date().toISOString(),
  };
}

export function isExternalIdentity(value: unknown): value is ExternalIdentity {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    typeof Reflect.get(value, 'id') === 'string' &&
    typeof Reflect.get(value, 'userId') === 'string' &&
    typeof Reflect.get(value, 'provider') === 'string' &&
    typeof Reflect.get(value, 'providerAccountId') === 'string' &&
    typeof Reflect.get(value, 'linkedAt') === 'string'
  );
}
