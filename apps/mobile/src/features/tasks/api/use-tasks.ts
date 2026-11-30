'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateTaskRequestDto, UpdateTaskRequestDto } from '@shared/dto/task.js';
import { createTaskSchema } from '@shared/schemas/task.js';
import {
  taskApi,
  type ListMyTasksInput,
  type ListTasksInput,
} from '../../../entities/task/api/task-api.js';
import { showApiError } from '../../../shared/api/show-api-error.js';
import { zodFormOptions } from '../../../shared/forms/use-zod-form.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';
import { queryKeys } from '../../../shared/query/query-key.factory.js';

const CURRENT_USER = 'current';

export const taskFormOptions = zodFormOptions(createTaskSchema);

function openTaskFilterKey(query: ListTasksInput): string {
  return JSON.stringify({
    keyword: query.keyword ?? null,
    category: query.category ?? null,
    minBudgetMinor: query.minBudgetMinor ?? null,
    maxBudgetMinor: query.maxBudgetMinor ?? null,
    deadlineBefore: query.deadlineBefore ?? null,
    page: query.page ?? 1,
    limit: query.limit ?? 20,
  });
}

function myTaskFilterKey(query: ListMyTasksInput): string {
  return JSON.stringify({
    status: query.status ?? null,
    page: query.page ?? 1,
    limit: query.limit ?? 20,
  });
}

export function useTasks(query: ListTasksInput = {}) {
  return useQuery({
    queryKey: queryKeys.taskList(CURRENT_USER, openTaskFilterKey(query)),
    queryFn: () => taskApi.list(query),
  });
}

export function useMyTasks(query: ListMyTasksInput = {}) {
  return useQuery({
    queryKey: queryKeys.tasks(CURRENT_USER, myTaskFilterKey(query)),
    queryFn: () => taskApi.listMine(query),
  });
}

export function useTask(taskId: string) {
  return useQuery({
    queryKey: queryKeys.task(CURRENT_USER, taskId),
    queryFn: () => taskApi.get(taskId),
    enabled: taskId.length > 0,
  });
}

export function useTaskStatus(taskId: string) {
  return useQuery({
    queryKey: queryKeys.taskStatus(CURRENT_USER, taskId),
    queryFn: () => taskApi.get(taskId),
    enabled: taskId.length > 0,
  });
}

export function useCreateTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskRequestDto) => taskApi.create(input),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'task-created', CURRENT_USER);
    },
    onError: showApiError,
  });
}

export function usePublishTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => taskApi.publish(taskId),
    onSuccess: async (_task, taskId) => {
      await invalidateAfterMutation(client, 'task-published', CURRENT_USER, taskId);
    },
    onError: showApiError,
  });
}

export function useUpdateTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: UpdateTaskRequestDto }) =>
      taskApi.update(taskId, input),
    onSuccess: async (_task, variables) => {
      await invalidateAfterMutation(client, 'task-updated', CURRENT_USER, variables.taskId);
    },
    onError: showApiError,
  });
}

export function useCloseTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => taskApi.close(taskId),
    onSuccess: async (_task, taskId) => {
      await invalidateAfterMutation(client, 'task-closed', CURRENT_USER, taskId);
    },
    onError: showApiError,
  });
}

export function useCancelTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => taskApi.cancel(taskId),
    onSuccess: async (_task, taskId) => {
      await invalidateAfterMutation(client, 'task-cancelled', CURRENT_USER, taskId);
    },
    onError: showApiError,
  });
}
