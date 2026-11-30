import type { QueryKey as TanStackQueryKey } from '@tanstack/react-query';
import type { ConversationTargetType } from '@shared/constants/index.js';

export type QueryKey = TanStackQueryKey;

export class QueryKeyFactory {
  all(): QueryKey {
    return ['all'] as const;
  }

  userProfile(userId: string): QueryKey {
    return ['user', 'profile', userId] as const;
  }

  userSessions(userId: string): QueryKey {
    return ['user', 'sessions', userId] as const;
  }

  beneficiaries(userId: string): QueryKey {
    return ['beneficiaries', 'list', userId] as const;
  }

  beneficiary(userId: string, beneficiaryId: string): QueryKey {
    return ['beneficiaries', 'detail', userId, beneficiaryId] as const;
  }

  deals(userId: string): QueryKey {
    return ['deals', 'list', userId] as const;
  }

  deal(userId: string, dealId: string): QueryKey {
    return ['deals', 'detail', userId, dealId] as const;
  }

  dealStatus(userId: string, dealId: string): QueryKey {
    return ['deals', 'status', userId, dealId] as const;
  }

  tasks(userId: string, filterKey?: string): QueryKey {
    return filterKey === undefined
      ? (['tasks', 'list', userId] as const)
      : (['tasks', 'list', userId, filterKey] as const);
  }

  taskList(userId: string, filterKey?: string): QueryKey {
    return filterKey === undefined
      ? (['tasks', 'open', userId] as const)
      : (['tasks', 'open', userId, filterKey] as const);
  }

  task(userId: string, taskId: string): QueryKey {
    return ['tasks', 'detail', userId, taskId] as const;
  }

  taskStatus(userId: string, taskId: string): QueryKey {
    return ['tasks', 'status', userId, taskId] as const;
  }

  responses(userId: string, filterKey?: string): QueryKey {
    return filterKey === undefined
      ? (['responses', 'list', userId] as const)
      : (['responses', 'list', userId, filterKey] as const);
  }

  responseList(userId: string, taskId: string, filterKey?: string): QueryKey {
    return filterKey === undefined
      ? (['responses', 'task', userId, taskId] as const)
      : (['responses', 'task', userId, taskId, filterKey] as const);
  }

  response(userId: string, responseId: string): QueryKey {
    return ['responses', 'detail', userId, responseId] as const;
  }

  agreements(userId: string, filterKey?: string): QueryKey {
    return filterKey === undefined
      ? (['agreements', 'list', userId] as const)
      : (['agreements', 'list', userId, filterKey] as const);
  }

  agreementList(userId: string, taskId: string, filterKey?: string): QueryKey {
    return filterKey === undefined
      ? (['agreements', 'task', userId, taskId] as const)
      : (['agreements', 'task', userId, taskId, filterKey] as const);
  }

  agreement(userId: string, agreementId: string): QueryKey {
    return ['agreements', 'detail', userId, agreementId] as const;
  }

  conversations(userId: string): QueryKey {
    return ['conversations', userId] as const;
  }

  conversation(
    userId: string,
    targetType: ConversationTargetType,
    targetId: string,
    filterKey?: string,
  ): QueryKey {
    return filterKey === undefined
      ? (['conversations', userId, targetType, targetId] as const)
      : (['conversations', userId, targetType, targetId, filterKey] as const);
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
