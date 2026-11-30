'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listMyResponsesQuerySchema,
  listTaskResponsesQuerySchema,
  submitTaskResponseSchema,
  updateTaskResponseSchema,
} from '@shared/schemas/task-response';
import { z } from 'zod';
import { taskResponseApi } from '../../../entities/task-response/api/task-response-api';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { invalidateAfterMutation } from '../../../shared/query/invalidation';
import { queryKeys } from '../../../shared/query/query-key.factory';

const CURRENT_USER = 'current';

export type SubmitResponseInput = z.input<typeof submitTaskResponseSchema>;
export type UpdateResponseInput = z.input<typeof updateTaskResponseSchema>;
export type TaskResponseListFilters = z.input<typeof listTaskResponsesQuerySchema>;
export type MyResponseListFilters = z.input<typeof listMyResponsesQuerySchema>;

export function useTaskResponses(
  taskId: string,
  filters: TaskResponseListFilters = {},
  enabled = true,
) {
  const query = listTaskResponsesQuerySchema.parse(filters);
  return useQuery({
    queryKey: queryKeys.responseList(CURRENT_USER, 'task', query, taskId),
    queryFn: () => taskResponseApi.listForTask(taskId, query),
    enabled: taskId.length > 0 && enabled,
  });
}

export function useMyResponses(filters: MyResponseListFilters = {}, enabled = true) {
  const query = listMyResponsesQuerySchema.parse(filters);
  return useQuery({
    queryKey: queryKeys.responseList(CURRENT_USER, 'mine', query),
    queryFn: () => taskResponseApi.listMine(query),
    enabled,
  });
}

export function useSubmitTaskResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: SubmitResponseInput }) =>
      taskResponseApi.submit(taskId, submitTaskResponseSchema.parse(input)),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'response-submitted', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useUpdateTaskResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ responseId, input }: { responseId: string; input: UpdateResponseInput }) =>
      taskResponseApi.update(responseId, updateTaskResponseSchema.parse(input)),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'response-updated', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useWithdrawTaskResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (responseId: string) => taskResponseApi.withdraw(responseId),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'response-withdrawn', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useRejectTaskResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (responseId: string) => taskResponseApi.reject(responseId),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'response-rejected', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}
