'use client';

import { PERSONAL_PAGE_SIZE, TASK_CATEGORIES } from '@shared/constants/index';
import { listTasksQuerySchema, taskCategorySchema } from '@shared/schemas/task';
import type * as React from 'react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useTasks, type TaskListFilters } from '../../../features/tasks/api/use-tasks';
import { zodFormOptions } from '../../../shared/forms/use-zod-form';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';
import { FormField } from '../../../shared/ui/form-field';
import { Input } from '../../../shared/ui/input';

const taskSearchFormSchema = z.object({
  keyword: z.string(),
  category: z.union([taskCategorySchema, z.literal('')]),
  minBudgetMinor: z.string(),
  maxBudgetMinor: z.string(),
  deadlineBefore: z.string(),
});

type TaskSearchFormValues = z.input<typeof taskSearchFormSchema>;

const defaultValues: TaskSearchFormValues = {
  keyword: '',
  category: '',
  minBudgetMinor: '',
  maxBudgetMinor: '',
  deadlineBefore: '',
};

export interface TaskSearchProps {
  readonly onSelectTask?: (taskId: string) => void;
}

function buildQuery(values: TaskSearchFormValues, page: number): Record<string, unknown> {
  const query: Record<string, unknown> = { page, limit: PERSONAL_PAGE_SIZE };
  const keyword = values.keyword.trim();
  if (keyword.length > 0) {
    query['keyword'] = keyword;
  }
  if (values.category !== '') {
    query['category'] = values.category;
  }
  if (values.minBudgetMinor !== '') {
    query['minBudgetMinor'] = Number(values.minBudgetMinor);
  }
  if (values.maxBudgetMinor !== '') {
    query['maxBudgetMinor'] = Number(values.maxBudgetMinor);
  }
  if (values.deadlineBefore !== '') {
    query['deadlineBefore'] = values.deadlineBefore;
  }
  return query;
}

export function TaskSearch({ onSelectTask }: TaskSearchProps): React.JSX.Element {
  const [filters, setFilters] = useState<TaskListFilters>({
    page: 1,
    limit: PERSONAL_PAGE_SIZE,
  });
  const [page, setPage] = useState(1);
  const form = useForm<TaskSearchFormValues>({
    ...zodFormOptions(taskSearchFormSchema),
    defaultValues,
  });
  const tasksQuery = useTasks(filters);
  const tasks = tasksQuery.data?.data ?? [];
  const meta = tasksQuery.data?.meta;

  function applyFilters(values: TaskSearchFormValues): void {
    const parsed = listTasksQuerySchema.safeParse(buildQuery(values, 1));
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === 'string' && field in values) {
          form.setError(field as keyof TaskSearchFormValues, { message: issue.message });
        }
      }
      return;
    }
    setFilters(parsed.data);
    setPage(1);
  }

  function goToPage(next: number): void {
    const parsed = listTasksQuerySchema.safeParse({ ...filters, page: next });
    if (!parsed.success) {
      return;
    }
    setFilters(parsed.data);
    setPage(next);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Find tasks</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(applyFilters)}>
          <FormField name="keyword" label="Keyword" error={form.formState.errors.keyword?.message}>
            <Input id="keyword" {...form.register('keyword')} />
          </FormField>
          <FormField
            name="category"
            label="Category"
            error={form.formState.errors.category?.message}
          >
            <select
              id="category"
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              {...form.register('category')}
            >
              <option value="">Any category</option>
              {TASK_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            name="minBudgetMinor"
            label="Min budget (minor units)"
            error={form.formState.errors.minBudgetMinor?.message}
          >
            <Input id="minBudgetMinor" type="number" {...form.register('minBudgetMinor')} />
          </FormField>
          <FormField
            name="maxBudgetMinor"
            label="Max budget (minor units)"
            error={form.formState.errors.maxBudgetMinor?.message}
          >
            <Input id="maxBudgetMinor" type="number" {...form.register('maxBudgetMinor')} />
          </FormField>
          <FormField
            name="deadlineBefore"
            label="Deadline before (UTC ISO)"
            error={form.formState.errors.deadlineBefore?.message}
          >
            <Input id="deadlineBefore" {...form.register('deadlineBefore')} />
          </FormField>
          <div className="flex items-end gap-2">
            <Button type="submit" disabled={tasksQuery.isFetching}>
              Search
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                form.reset(defaultValues);
                setFilters({ page: 1, limit: PERSONAL_PAGE_SIZE });
                setPage(1);
              }}
            >
              Reset
            </Button>
          </div>
        </form>
        {tasksQuery.isError ? <p className="text-sm text-red-600">Unable to load tasks.</p> : null}
        {tasks.length === 0 ? (
          <p className="text-sm text-slate-500">No tasks.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {tasks.map((task) => (
              <li className="space-y-2 py-4" key={task.id}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{task.title}</p>
                    <p className="whitespace-pre-wrap text-sm text-slate-600">{task.description}</p>
                  </div>
                  <span className="shrink-0 rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                    {task.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>Category: {task.category}</span>
                  <span>
                    Budget: {(task.budgetMinor / 100).toFixed(2)} {task.currency}
                  </span>
                  <span>Deadline: {new Date(task.deadlineAt).toLocaleString()}</span>
                </div>
                {onSelectTask === undefined ? null : (
                  <Button size="sm" variant="outline" onClick={() => onSelectTask(task.id)}>
                    Respond
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1 || tasksQuery.isFetching}
            onClick={() => goToPage(Math.max(1, page - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-500">
            Page {meta?.page ?? page} of {meta?.totalPages ?? 1}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={meta?.hasNext !== true || tasksQuery.isFetching}
            onClick={() => goToPage(page + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
