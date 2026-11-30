'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateTaskResponseRequestDto,
  UpdateTaskResponseRequestDto,
} from '@shared/dto/task-response.js';
import { submitTaskResponseSchema } from '@shared/schemas/task-response.js';
import {
  taskResponseApi,
  type ListMyResponsesInput,
  type ListTaskResponsesInput,
} from '../../../entities/task-response/api/task-response-api.js';
import { showApiError } from '../../../shared/api/show-api-error.js';
import { zodFormOptions } from '../../../shared/forms/use-zod-form.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';
import { queryKeys } from '../../../shared/query/query-key.factory.js';

const CURRENT_USER = 'current';

export const responseFormOptions = zodFormOptions(submitTaskResponseSchema);

export interface SubmitResponseVariables {
  readonly taskId: string;
  readonly input: CreateTaskResponseRequestDto;
}

export interface UpdateResponseVariables {
  readonly responseId: string;
  readonly taskId?: string;
  readonly input: UpdateTaskResponseRequestDto;
}

export type ResponseActionVariables =
  | string
  | {
      readonly responseId: string;
      readonly taskId?: string;
    };

function responseFilterKey(query: ListTaskResponsesInput | ListMyResponsesInput): string {
  return JSON.stringify({
    status: query.status ?? null,
    page: query.page ?? 1,
    limit: query.limit ?? 20,
  });
}

function responseActionIds(input: ResponseActionVariables): {
  readonly responseId: string;
  readonly taskId?: string;
} {
  return typeof input === 'string' ? { responseId: input } : input;
}

export function useTaskResponses(taskId: string, query: ListTaskResponsesInput = {}) {
  return useQuery({
    queryKey: queryKeys.responseList(CURRENT_USER, taskId, responseFilterKey(query)),
    queryFn: () => taskResponseApi.list(taskId, query),
    enabled: taskId.length > 0,
  });
}

export function useMyResponses(query: ListMyResponsesInput = {}) {
  return useQuery({
    queryKey: queryKeys.responses(CURRENT_USER, responseFilterKey(query)),
    queryFn: () => taskResponseApi.listMine(query),
  });
}

export function useSubmitResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: SubmitResponseVariables) =>
      taskResponseApi.submit(taskId, input),
    onSuccess: async (response, variables) => {
      await invalidateAfterMutation(
        client,
        'response-submitted',
        CURRENT_USER,
        variables.taskId,
        response.id,
      );
    },
    onError: showApiError,
  });
}

export function useUpdateResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ responseId, input }: UpdateResponseVariables) =>
      taskResponseApi.update(responseId, input),
    onSuccess: async (response, variables) => {
      await invalidateAfterMutation(
        client,
        'response-updated',
        CURRENT_USER,
        variables.taskId ?? response.taskId,
        response.id,
      );
    },
    onError: showApiError,
  });
}

export function useWithdrawResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ResponseActionVariables) =>
      taskResponseApi.withdraw(responseActionIds(input).responseId),
    onSuccess: async (response, input) => {
      await invalidateAfterMutation(
        client,
        'response-withdrawn',
        CURRENT_USER,
        responseActionIds(input).taskId ?? response.taskId,
        response.id,
      );
    },
    onError: showApiError,
  });
}

export function useRejectResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ResponseActionVariables) =>
      taskResponseApi.reject(responseActionIds(input).responseId),
    onSuccess: async (response, input) => {
      await invalidateAfterMutation(
        client,
        'response-rejected',
        CURRENT_USER,
        responseActionIds(input).taskId ?? response.taskId,
        response.id,
      );
    },
    onError: showApiError,
  });
}

export const useSubmitTaskResponse = useSubmitResponse;
export const useUpdateTaskResponse = useUpdateResponse;
export const useWithdrawTaskResponse = useWithdrawResponse;
export const useRejectTaskResponse = useRejectResponse;
