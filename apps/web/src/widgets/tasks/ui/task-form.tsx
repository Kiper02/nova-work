'use client';

import { TASK_CATEGORIES } from '@shared/constants/index';
import { createTaskSchema } from '@shared/schemas/task';
import type * as React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCreateTask } from '../../../features/tasks/api/use-tasks';
import { zodFormOptions } from '../../../shared/forms/use-zod-form';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';
import { FormField } from '../../../shared/ui/form-field';
import { Input } from '../../../shared/ui/input';

type TaskFormValues = z.input<typeof createTaskSchema>;

export function TaskForm(): React.JSX.Element {
  const createTask = useCreateTask();
  const form = useForm<TaskFormValues>({
    ...zodFormOptions(createTaskSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'DEVELOPMENT',
      budgetMinor: 0,
      deadlineAt: '',
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Task details</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => {
            createTask.mutate(values, { onSuccess: () => form.reset() });
          })}
        >
          <FormField name="title" label="Title" error={form.formState.errors.title?.message}>
            <Input id="title" {...form.register('title')} />
          </FormField>
          <FormField
            name="description"
            label="Description"
            error={form.formState.errors.description?.message}
          >
            <textarea
              id="description"
              className="flex min-h-24 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              {...form.register('description')}
            />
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
              {TASK_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            name="budgetMinor"
            label="Budget (minor units)"
            error={form.formState.errors.budgetMinor?.message}
          >
            <Input
              id="budgetMinor"
              type="number"
              {...form.register('budgetMinor', { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            name="deadlineAt"
            label="Deadline (UTC ISO, e.g. 2026-12-01T12:00:00Z)"
            error={form.formState.errors.deadlineAt?.message}
          >
            <Input id="deadlineAt" {...form.register('deadlineAt')} />
          </FormField>
          <Button type="submit" disabled={createTask.isPending}>
            Create task
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
