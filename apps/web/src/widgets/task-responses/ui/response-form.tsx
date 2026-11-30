'use client';

import { PERSONAL_PAGE_SIZE } from '@shared/constants/index';
import { submitTaskResponseSchema, updateTaskResponseSchema } from '@shared/schemas/task-response';
import type * as React from 'react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { TaskResponseEntityView } from '../../../entities/task-response/api/task-response-api';
import {
  useRejectTaskResponse,
  useSubmitTaskResponse,
  useTaskResponses,
  useUpdateTaskResponse,
  useWithdrawTaskResponse,
  type SubmitResponseInput,
  type UpdateResponseInput,
} from '../../../features/task-responses/api/use-task-responses';
import { zodFormOptions } from '../../../shared/forms/use-zod-form';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';
import { FormField } from '../../../shared/ui/form-field';
import { Input } from '../../../shared/ui/input';

const textareaClassName =
  'flex min-h-24 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400';

function isActive(status: TaskResponseEntityView['status']): boolean {
  return status === 'SUBMITTED' || status === 'UPDATED';
}

export interface ResponseFormProps {
  readonly taskId: string;
  readonly onSubmitted?: () => void;
}

export function ResponseForm({ taskId, onSubmitted }: ResponseFormProps): React.JSX.Element {
  const submit = useSubmitTaskResponse();
  const form = useForm<SubmitResponseInput>({
    ...zodFormOptions(submitTaskResponseSchema),
    defaultValues: {
      proposedPriceMinor: 0,
      proposedCompletionAt: '',
      message: '',
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit response</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => {
            submit.mutate(
              { taskId, input: values },
              {
                onSuccess: () => {
                  form.reset();
                  onSubmitted?.();
                },
              },
            );
          })}
        >
          <FormField
            name="proposedPriceMinor"
            label="Proposed price (minor units)"
            error={form.formState.errors.proposedPriceMinor?.message}
          >
            <Input
              id="proposedPriceMinor"
              type="number"
              {...form.register('proposedPriceMinor', { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            name="proposedCompletionAt"
            label="Proposed completion (UTC ISO, e.g. 2026-12-01T12:00:00Z)"
            error={form.formState.errors.proposedCompletionAt?.message}
          >
            <Input id="proposedCompletionAt" {...form.register('proposedCompletionAt')} />
          </FormField>
          <FormField name="message" label="Message" error={form.formState.errors.message?.message}>
            <textarea id="message" className={textareaClassName} {...form.register('message')} />
          </FormField>
          <Button type="submit" disabled={submit.isPending}>
            Submit response
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export interface UpdateResponseFormProps {
  readonly response: TaskResponseEntityView;
}

export function UpdateResponseForm({ response }: UpdateResponseFormProps): React.JSX.Element {
  const update = useUpdateTaskResponse();
  const form = useForm<UpdateResponseInput>({
    ...zodFormOptions(updateTaskResponseSchema),
    defaultValues: {
      proposedPriceMinor: response.proposedPriceMinor,
      proposedCompletionAt: response.proposedCompletionAt,
      message: response.message,
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Update response</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => {
            update.mutate({ responseId: response.id, input: values });
          })}
        >
          <FormField
            name="proposedPriceMinor"
            label="Proposed price (minor units)"
            error={form.formState.errors.proposedPriceMinor?.message}
          >
            <Input
              id="proposedPriceMinor"
              type="number"
              {...form.register('proposedPriceMinor', { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            name="proposedCompletionAt"
            label="Proposed completion (UTC ISO)"
            error={form.formState.errors.proposedCompletionAt?.message}
          >
            <Input id="proposedCompletionAt" {...form.register('proposedCompletionAt')} />
          </FormField>
          <FormField name="message" label="Message" error={form.formState.errors.message?.message}>
            <textarea id="message" className={textareaClassName} {...form.register('message')} />
          </FormField>
          <Button type="submit" disabled={update.isPending}>
            Update response
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export interface WithdrawResponseButtonProps {
  readonly response: TaskResponseEntityView;
}

export function WithdrawResponseButton({
  response,
}: WithdrawResponseButtonProps): React.JSX.Element | null {
  const withdraw = useWithdrawTaskResponse();
  if (!isActive(response.status)) {
    return null;
  }
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={withdraw.isPending}
      onClick={() => withdraw.mutate(response.id)}
    >
      Withdraw
    </Button>
  );
}

export interface OwnerResponseReviewProps {
  readonly taskId: string;
}

export function OwnerResponseReview({ taskId }: OwnerResponseReviewProps): React.JSX.Element {
  const [page, setPage] = useState(1);
  const responsesQuery = useTaskResponses(taskId, { page, limit: PERSONAL_PAGE_SIZE });
  const reject = useRejectTaskResponse();
  const responses = responsesQuery.data?.data ?? [];
  const meta = responsesQuery.data?.meta;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Task responses</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {responsesQuery.isError ? (
          <p className="text-sm text-red-600">Unable to load responses.</p>
        ) : null}
        {responses.length === 0 ? (
          <p className="text-sm text-slate-500">No responses.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {responses.map((response) => (
              <li className="space-y-2 py-4" key={response.id}>
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-medium text-slate-900">
                    Performer: {response.performerId}
                  </p>
                  <span className="shrink-0 rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                    {response.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>Price: {(response.proposedPriceMinor / 100).toFixed(2)} RUB</span>
                  <span>
                    Completion: {new Date(response.proposedCompletionAt).toLocaleString()}
                  </span>
                  <span>Submitted: {new Date(response.submittedAt).toLocaleString()}</span>
                  <span>Updated: {new Date(response.updatedAt).toLocaleString()}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm text-slate-600">{response.message}</p>
                {isActive(response.status) ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reject.isPending}
                    onClick={() => reject.mutate(response.id)}
                  >
                    Reject
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1 || responsesQuery.isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-500">
            Page {meta?.page ?? page} of {meta?.totalPages ?? 1}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={meta?.hasNext !== true || responsesQuery.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
