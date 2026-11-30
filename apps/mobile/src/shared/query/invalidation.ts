import type { QueryClient } from '@tanstack/react-query';
import { queryKeys, type QueryKey } from './query-key.factory.js';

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
  | 'task-published'
  | 'task-updated'
  | 'task-closed'
  | 'task-cancelled'
  | 'response-submitted'
  | 'response-updated'
  | 'response-withdrawn'
  | 'response-rejected'
  | 'agreement-created'
  | 'agreement-updated'
  | 'message-sent';

function responseMutationKeys(
  userId: string,
  taskId: string | undefined,
  responseId: string | undefined,
): readonly QueryKey[] {
  return [
    queryKeys.responses(userId),
    queryKeys.tasks(userId),
    queryKeys.taskList(userId),
    ...(taskId === undefined
      ? []
      : [
          queryKeys.task(userId, taskId),
          queryKeys.taskStatus(userId, taskId),
          queryKeys.responseList(userId, taskId),
        ]),
    ...(responseId === undefined ? [] : [queryKeys.response(userId, responseId)]),
  ];
}

export function keysForMutation(
  kind: MutationKind,
  userId: string,
  taskId?: string,
  responseId?: string,
  agreementId?: string,
): readonly QueryKey[] {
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
      return [queryKeys.tasks(userId), queryKeys.taskList(userId)];
    case 'task-published':
    case 'task-updated':
    case 'task-closed':
    case 'task-cancelled':
      return [
        queryKeys.tasks(userId),
        queryKeys.taskList(userId),
        ...(taskId === undefined
          ? []
          : [queryKeys.task(userId, taskId), queryKeys.taskStatus(userId, taskId)]),
      ];
    case 'response-submitted':
    case 'response-updated':
    case 'response-withdrawn':
    case 'response-rejected':
      return responseMutationKeys(userId, taskId, responseId);
    case 'agreement-created':
    case 'agreement-updated':
      return [
        ...responseMutationKeys(userId, taskId, responseId),
        queryKeys.agreements(userId),
        ...(taskId === undefined ? [] : [queryKeys.agreementList(userId, taskId)]),
        ...(agreementId === undefined ? [] : [queryKeys.agreement(userId, agreementId)]),
      ];
    case 'message-sent':
      return [
        queryKeys.conversations(userId),
        ...(taskId === undefined ? [] : [queryKeys.conversation(userId, 'TASK', taskId)]),
        ...(agreementId === undefined
          ? []
          : [queryKeys.conversation(userId, 'AGREEMENT', agreementId)]),
      ];
  }
}

export async function invalidateAfterMutation(
  client: QueryClient,
  kind: MutationKind,
  userId: string,
  taskId?: string,
  responseId?: string,
  agreementId?: string,
): Promise<void> {
  await Promise.all(
    keysForMutation(kind, userId, taskId, responseId, agreementId).map((queryKey) =>
      client.invalidateQueries({ queryKey }),
    ),
  );
}

export async function invalidateUserFamily(client: QueryClient, userId: string): Promise<void> {
  await client.invalidateQueries({ queryKey: ['user', userId] });
}
