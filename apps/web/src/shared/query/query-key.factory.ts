import type { QueryKey as TanStackQueryKey } from '@tanstack/react-query';
import type { ConversationTargetType } from '@shared/constants/index';
import type { ListMyAgreementsQueryDto } from '@shared/dto/agreement';
import type { ListMessagesQueryDto } from '@shared/dto/conversation';
import type { ListMyResponsesQueryDto, ListTaskResponsesQueryDto } from '@shared/dto/task-response';
import type { ListMyTasksQueryDto, ListTasksQueryDto } from '@shared/dto/task';

export type QueryKey = TanStackQueryKey;

export type TaskListScope = 'open' | 'mine';

export type TaskListKeyParams = ListTasksQueryDto | ListMyTasksQueryDto;

export type ResponseListScope = 'task' | 'mine';

export type ResponseListKeyParams = ListTaskResponsesQueryDto | ListMyResponsesQueryDto;

export type AgreementListScope = 'mine';

export type AgreementListKeyParams = ListMyAgreementsQueryDto;

export type ConversationListKeyParams = ListMessagesQueryDto;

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

  tasks(userId: string): QueryKey {
    return ['tasks', userId] as const;
  }

  taskList(userId: string, scope: TaskListScope, params: TaskListKeyParams): QueryKey {
    return ['tasks', userId, 'list', scope, params] as const;
  }

  task(userId: string, taskId: string): QueryKey {
    return ['tasks', userId, 'detail', taskId] as const;
  }

  taskStatus(userId: string, taskId: string): QueryKey {
    return ['tasks', userId, 'status', taskId] as const;
  }

  responses(userId: string): QueryKey {
    return ['responses', userId] as const;
  }

  responseList(
    userId: string,
    scope: ResponseListScope,
    params: ResponseListKeyParams,
    taskId?: string,
  ): QueryKey {
    return taskId === undefined
      ? (['responses', userId, 'list', scope, params] as const)
      : (['responses', userId, 'list', scope, taskId, params] as const);
  }

  response(userId: string, responseId: string): QueryKey {
    return ['responses', userId, 'detail', responseId] as const;
  }

  agreements(userId: string): QueryKey {
    return ['agreements', userId] as const;
  }

  agreementList(
    userId: string,
    scope: AgreementListScope,
    params: AgreementListKeyParams,
  ): QueryKey {
    return ['agreements', userId, 'list', scope, params] as const;
  }

  agreement(userId: string, agreementId: string): QueryKey {
    return ['agreements', userId, 'detail', agreementId] as const;
  }

  conversations(userId: string): QueryKey {
    return ['conversations', userId] as const;
  }

  conversationList(
    userId: string,
    targetType: ConversationTargetType,
    targetId: string,
    params: ConversationListKeyParams,
  ): QueryKey {
    return ['conversations', userId, 'list', targetType, targetId, params] as const;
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
