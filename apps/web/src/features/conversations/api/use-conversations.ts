'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listMessagesQuerySchema, postMessageSchema } from '@shared/schemas/conversation';
import { z } from 'zod';
import { conversationApi } from '../../../entities/conversation/api/conversation-api';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { invalidateAfterMutation } from '../../../shared/query/invalidation';
import { queryKeys } from '../../../shared/query/query-key.factory';

const CURRENT_USER = 'current';

export type MessageListFilters = z.input<typeof listMessagesQuerySchema>;
export type PostMessageInput = z.input<typeof postMessageSchema>;

export function useTaskMessages(taskId: string, filters: MessageListFilters = {}, enabled = true) {
  const query = listMessagesQuerySchema.parse(filters);
  return useQuery({
    queryKey: queryKeys.conversationList(CURRENT_USER, 'TASK', taskId, query),
    queryFn: () => conversationApi.listTaskMessages(taskId, query),
    enabled: enabled && taskId.length > 0,
  });
}

export function useAgreementMessages(
  agreementId: string,
  filters: MessageListFilters = {},
  enabled = true,
) {
  const query = listMessagesQuerySchema.parse(filters);
  return useQuery({
    queryKey: queryKeys.conversationList(CURRENT_USER, 'AGREEMENT', agreementId, query),
    queryFn: () => conversationApi.listAgreementMessages(agreementId, query),
    enabled: enabled && agreementId.length > 0,
  });
}

export function usePostTaskMessage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: PostMessageInput }) =>
      conversationApi.postTaskMessage(taskId, postMessageSchema.parse(input)),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'task-message-sent', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function usePostAgreementMessage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ agreementId, input }: { agreementId: string; input: PostMessageInput }) =>
      conversationApi.postAgreementMessage(agreementId, postMessageSchema.parse(input)),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'agreement-message-sent', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}
