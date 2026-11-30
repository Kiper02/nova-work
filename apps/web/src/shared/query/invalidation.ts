import type { QueryClient } from '@tanstack/react-query';
import { queryKeys, type QueryKey } from './query-key.factory';

export type MutationKind =
  | 'login'
  | 'register'
  | 'logout'
  | 'session-revoked'
  | 'beneficiary-created'
  | 'deal-created'
  | 'deal-held'
  | 'deal-split'
  | 'deal-paid'
  | 'task-created'
  | 'task-updated'
  | 'task-published'
  | 'task-closed'
  | 'task-cancelled'
  | 'response-submitted'
  | 'response-updated'
  | 'response-withdrawn'
  | 'response-rejected'
  | 'agreement-created'
  | 'agreement-confirmed'
  | 'agreement-rejected'
  | 'agreement-cancelled'
  | 'task-message-sent'
  | 'agreement-message-sent';

export function keysForMutation(kind: MutationKind, userId: string): readonly QueryKey[] {
  switch (kind) {
    case 'login':
    case 'register':
    case 'logout':
      return [queryKeys.userProfile(userId), queryKeys.userSessions(userId)];
    case 'session-revoked':
      return [queryKeys.userSessions(userId)];
    case 'beneficiary-created':
      return [queryKeys.beneficiaries(userId), queryKeys.userProfile(userId)];
    case 'deal-created':
    case 'deal-held':
    case 'deal-split':
    case 'deal-paid':
      return [queryKeys.deals(userId)];
    case 'task-created':
    case 'task-updated':
    case 'task-published':
    case 'task-closed':
    case 'task-cancelled':
      return [queryKeys.tasks(userId)];
    case 'response-submitted':
    case 'response-updated':
    case 'response-withdrawn':
    case 'response-rejected':
      return [queryKeys.responses(userId), queryKeys.tasks(userId)];
    case 'agreement-created':
    case 'agreement-confirmed':
    case 'agreement-rejected':
    case 'agreement-cancelled':
      return [queryKeys.agreements(userId), queryKeys.responses(userId), queryKeys.tasks(userId)];
    case 'task-message-sent':
    case 'agreement-message-sent':
      return [queryKeys.conversations(userId)];
  }
}

export async function invalidateAfterMutation(
  client: QueryClient,
  kind: MutationKind,
  userId: string,
): Promise<void> {
  await Promise.all(
    keysForMutation(kind, userId).map((queryKey) => client.invalidateQueries({ queryKey })),
  );
}

export async function invalidateUserFamily(client: QueryClient, userId: string): Promise<void> {
  await client.invalidateQueries({ queryKey: ['user', userId] });
}
