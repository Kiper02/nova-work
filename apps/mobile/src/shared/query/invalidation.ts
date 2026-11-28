import { queryKeys, keyToString, type QueryKey } from './query-key.factory.js';
import type { QueryClient } from './query-provider.js';

export type MutationKind =
  | 'login'
  | 'register'
  | 'logout'
  | 'beneficiary-created'
  | 'deal-created'
  | 'deal-held'
  | 'deal-split'
  | 'deal-paid';

export function keysForMutation(kind: MutationKind, userId: string): readonly QueryKey[] {
  switch (kind) {
    case 'login':
    case 'register':
    case 'logout':
      return [queryKeys.userProfile(userId), queryKeys.userSessions(userId)];
    case 'beneficiary-created':
      return [queryKeys.beneficiaries(userId), queryKeys.userProfile(userId)];
    case 'deal-created':
    case 'deal-held':
    case 'deal-split':
    case 'deal-paid':
      return [queryKeys.deals(userId)];
  }
}

export function invalidateAfterMutation(
  client: QueryClient,
  kind: MutationKind,
  userId: string,
): readonly QueryKey[] {
  const targets = new Set(keysForMutation(kind, userId).map(keyToString));
  return client.invalidate((key) => targets.has(keyToString(key)));
}

export function invalidateUserFamily(client: QueryClient, userId: string): readonly QueryKey[] {
  return client.invalidate((key) => key[0] === 'user' && key.includes(userId));
}
