'use client';

import { PERSONAL_PAGE_SIZE } from '@shared/constants/index';
import { useRouter } from 'next/navigation';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import type { TaskResponseEntityView } from '../../../entities/task-response/api/task-response-api';
import { useAcceptResponse } from '../../../features/agreements/api/use-agreements';
import { useTask } from '../../../features/tasks/api/use-tasks';
import { useTaskResponses } from '../../../features/task-responses/api/use-task-responses';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';

function isActive(status: TaskResponseEntityView['status']): boolean {
  return status === 'SUBMITTED' || status === 'UPDATED';
}

export interface ResponseReviewProps {
  readonly taskId: string;
}

export function ResponseReview({ taskId }: ResponseReviewProps): React.JSX.Element {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const responsesQuery = useTaskResponses(taskId, { page, limit: PERSONAL_PAGE_SIZE });
  const taskQuery = useTask(taskId);
  const accept = useAcceptResponse();
  const responses = responsesQuery.data?.data ?? [];
  const meta = responsesQuery.data?.meta;
  const scope = taskQuery.data?.description ?? '';

  useEffect(() => {
    if (responsesQuery.isError) {
      showApiErrorToast(responsesQuery.error);
    }
  }, [responsesQuery.isError, responsesQuery.error]);

  useEffect(() => {
    if (taskQuery.isError) {
      showApiErrorToast(taskQuery.error);
    }
  }, [taskQuery.isError, taskQuery.error]);

  function renderTerms(response: TaskResponseEntityView): React.JSX.Element {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1 rounded-md border border-slate-200 p-3">
          <p className="text-xs font-semibold uppercase text-slate-500">Original response terms</p>
          <p className="text-sm text-slate-700">
            Price: {(response.proposedPriceMinor / 100).toFixed(2)} RUB
          </p>
          <p className="text-sm text-slate-700">
            Completion: {new Date(response.proposedCompletionAt).toLocaleString()}
          </p>
          <p className="whitespace-pre-wrap text-sm text-slate-700">{response.message}</p>
        </div>
        <div className="space-y-1 rounded-md border border-slate-200 p-3">
          <p className="text-xs font-semibold uppercase text-slate-500">Final agreement preview</p>
          <p className="text-sm text-slate-700">
            Amount: {(response.proposedPriceMinor / 100).toFixed(2)} RUB
          </p>
          <p className="text-sm text-slate-700">
            Completion target: {new Date(response.proposedCompletionAt).toLocaleString()}
          </p>
          <p className="whitespace-pre-wrap text-sm text-slate-700">{scope}</p>
        </div>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Review responses</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {responsesQuery.isError ? (
          <p className="text-sm text-red-600">Unable to load responses for this task.</p>
        ) : null}
        {responses.length === 0 ? (
          <p className="text-sm text-slate-500">No responses.</p>
        ) : (
          <ul className="space-y-4">
            {responses.map((response) => (
              <li
                className="space-y-3 border-b border-slate-200 pb-4 last:border-b-0"
                key={response.id}
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-medium text-slate-900">
                    Performer: {response.performerId}
                  </p>
                  <span className="shrink-0 rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                    {response.status}
                  </span>
                </div>
                {renderTerms(response)}
                {isActive(response.status) ? (
                  <Button
                    size="sm"
                    disabled={accept.isPending}
                    onClick={() =>
                      accept.mutate(response.id, {
                        onSuccess: (agreement) => {
                          router.push(`/agreements/${encodeURIComponent(agreement.id)}`);
                        },
                      })
                    }
                  >
                    Accept and create agreement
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
