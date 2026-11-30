'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createTaskSchema,
  listMyTasksQuerySchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from '@shared/schemas/task';
import { z } from 'zod';
import { taskApi } from '../../../entities/task/api/task-api';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { invalidateAfterMutation } from '../../../shared/query/invalidation';
import { queryKeys } from '../../../shared/query/query-key.factory';

const CURRENT_USER = 'current';

export type CreateTaskInput = z.input<typeof createTaskSchema>;
export type UpdateTaskInput = z.input<typeof updateTaskSchema>;
export type TaskListFilters = z.input<typeof listTasksQuerySchema>;
export type MyTaskListFilters = z.input<typeof listMyTasksQuerySchema>;

export function useTasks(filters: TaskListFilters = {}, enabled = true) {
  const query = listTasksQuerySchema.parse(filters);
  return useQuery({
    queryKey: queryKeys.taskList(CURRENT_USER, 'open', query),
    queryFn: () => taskApi.listOpen(query),
    enabled,
  });
}

export function useMyTasks(filters: MyTaskListFilters = {}, enabled = true) {
  const query = listMyTasksQuerySchema.parse(filters);
  return useQuery({
    queryKey: queryKeys.taskList(CURRENT_USER, 'mine', query),
    queryFn: () => taskApi.listMine(query),
    enabled,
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
    select: (task) => task.status,
    enabled: taskId.length > 0,
  });
}

export function useCreateTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => taskApi.create(createTaskSchema.parse(input)),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'task-created', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useUpdateTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: UpdateTaskInput }) =>
      taskApi.update(taskId, updateTaskSchema.parse(input)),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'task-updated', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function usePublishTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => taskApi.publish(taskId),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'task-published', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useCloseTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => taskApi.close(taskId),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'task-closed', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useCancelTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => taskApi.cancel(taskId),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'task-cancelled', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}
