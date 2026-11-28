export type QueryKey = readonly [string, ...string[]];

export class QueryKeyFactory {
  all(): QueryKey {
    return ['all'];
  }

  userProfile(userId: string): QueryKey {
    return ['user', 'profile', userId];
  }

  userSessions(userId: string): QueryKey {
    return ['user', 'sessions', userId];
  }

  beneficiaries(userId: string): QueryKey {
    return ['beneficiaries', 'list', userId];
  }

  beneficiary(userId: string, beneficiaryId: string): QueryKey {
    return ['beneficiaries', 'detail', userId, beneficiaryId];
  }

  deals(userId: string): QueryKey {
    return ['deals', 'list', userId];
  }

  deal(userId: string, dealId: string): QueryKey {
    return ['deals', 'detail', userId, dealId];
  }

  dealStatus(userId: string, dealId: string): QueryKey {
    return ['deals', 'status', userId, dealId];
  }
}

export const queryKeys = new QueryKeyFactory();

export function keyToString(key: QueryKey): string {
  return JSON.stringify(key);
}

export function isQueryKey(value: unknown): value is QueryKey {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((segment) => typeof segment === 'string')
  );
}
