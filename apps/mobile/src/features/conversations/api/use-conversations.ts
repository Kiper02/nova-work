'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ConversationTargetType } from '@shared/constants/index.js';
import { postMessageSchema } from '@shared/schemas/conversation.js';
import {
  conversationApi,
  type ListMessagesInput,
  type SendMessageInput,
} from '../../../entities/conversation/api/conversation-api.js';
import { showApiError } from '../../../shared/api/show-api-error.js';
import { zodFormOptions } from '../../../shared/forms/use-zod-form.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';
import { queryKeys } from '../../../shared/query/query-key.factory.js';

const CURRENT_USER = 'current';

export const messageFormOptions = zodFormOptions(postMessageSchema);

export interface SendMessageVariables {
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
  readonly input: SendMessageInput;
}

function conversationFilterKey(query: ListMessagesInput): string {
  return JSON.stringify({
    page: query.page ?? 1,
    limit: query.limit ?? 20,
  });
}

export function useConversation(
  targetType: ConversationTargetType,
  targetId: string,
  query: ListMessagesInput = {},
) {
  return useQuery({
    queryKey: queryKeys.conversation(
      CURRENT_USER,
      targetType,
      targetId,
      conversationFilterKey(query),
    ),
    queryFn: () => conversationApi.list(targetType, targetId, query),
    enabled: targetId.length > 0,
  });
}

export function useTaskConversation(taskId: string, query: ListMessagesInput = {}) {
  return useConversation('TASK', taskId, query);
}

export function useAgreementConversation(agreementId: string, query: ListMessagesInput = {}) {
  return useConversation('AGREEMENT', agreementId, query);
}

export function useSendMessage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ targetType, targetId, input }: SendMessageVariables) =>
      conversationApi.post(targetType, targetId, input),
    onSuccess: async (_message, variables) => {
      if (variables.targetType === 'TASK') {
        await invalidateAfterMutation(client, 'message-sent', CURRENT_USER, variables.targetId);
        return;
      }
      await invalidateAfterMutation(
        client,
        'message-sent',
        CURRENT_USER,
        undefined,
        undefined,
        variables.targetId,
      );
    },
    onError: showApiError,
  });
}
