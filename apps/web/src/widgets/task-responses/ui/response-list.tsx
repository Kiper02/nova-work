'use client';

import {
  PERSONAL_PAGE_SIZE,
  TASK_RESPONSE_STATUSES,
  type TaskResponseStatus,
} from '@shared/constants/index';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import type { TaskResponseEntityView } from '../../../entities/task-response/api/task-response-api';
import { useTask } from '../../../features/tasks/api/use-tasks';
import { useMyResponses } from '../../../features/task-responses/api/use-task-responses';
import { apiErrorMessage } from '../../../shared/api/api-error';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';

function ResponseDetailPanel({
  response,
  onClose,
}: {
  readonly response: TaskResponseEntityView;
  readonly onClose: () => void;
}): React.JSX.Element {
  const taskQuery = useTask(response.taskId);

  if (taskQuery.isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Response unavailable</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-red-600">{apiErrorMessage(taskQuery.error)}</p>
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Response details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {taskQuery.data === undefined ? (
          <p className="text-sm text-slate-500">Loading task…</p>
        ) : (
          <>
            <p className="text-sm font-medium text-slate-900">Task: {taskQuery.data.title}</p>
            <p className="whitespace-pre-wrap text-sm text-slate-700">{response.message}</p>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
              <span>Status: {response.status}</span>
              <span>Task status: {taskQuery.data.status}</span>
              <span>Task deadline: {new Date(taskQuery.data.deadlineAt).toLocaleString()}</span>
              <span>Proposed price: {(response.proposedPriceMinor / 100).toFixed(2)} RUB</span>
              <span>
                Proposed completion: {new Date(response.proposedCompletionAt).toLocaleString()}
              </span>
              <span>Submitted: {new Date(response.submittedAt).toLocaleString()}</span>
              <span>Updated: {new Date(response.updatedAt).toLocaleString()}</span>
            </div>
          </>
        )}
        <Button size="sm" variant="outline" onClick={onClose}>
          Close
        </Button>
      </CardContent>
    </Card>
  );
}

export function ResponseList(): React.JSX.Element {
  const [statusFilter, setStatusFilter] = useState<TaskResponseStatus | ''>('');
  const [page, setPage] = useState(1);
  const [selectedResponse, setSelectedResponse] = useState<TaskResponseEntityView | null>(null);
  const query = useMyResponses({
    page,
    limit: PERSONAL_PAGE_SIZE,
    ...(statusFilter === '' ? {} : { status: statusFilter }),
  });
  const responses = query.data?.data ?? [];
  const meta = query.data?.meta;

  useEffect(() => {
    if (query.isError) {
      showApiErrorToast(query.error);
    }
  }, [query.isError, query.error]);

  function changeStatus(value: string): void {
    setStatusFilter(TASK_RESPONSE_STATUSES.find((status) => status === value) ?? '');
    setPage(1);
    setSelectedResponse(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>My responses</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <label
          className="flex flex-col gap-1 text-sm text-slate-600"
          htmlFor="response-status-filter"
        >
          Status
          <select
            className="flex h-10 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            id="response-status-filter"
            onChange={(event) => changeStatus(event.target.value)}
            value={statusFilter}
          >
            <option value="">All statuses</option>
            {TASK_RESPONSE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        {query.isError ? (
          <p className="text-sm text-red-600">{apiErrorMessage(query.error)}</p>
        ) : null}
        <p className="text-sm text-slate-500">
          Total: {meta?.total ?? 0} · Page {meta?.page ?? page} of {meta?.totalPages ?? 1}
        </p>
        {responses.length === 0 ? (
          <p className="text-sm text-slate-500">No responses.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {responses.map((response) => (
              <li className="space-y-2 py-4" key={response.id}>
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-medium text-slate-900">Task: {response.taskId}</p>
                  <span className="shrink-0 rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                    {response.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>Proposed price: {(response.proposedPriceMinor / 100).toFixed(2)} RUB</span>
                  <span>
                    Proposed completion: {new Date(response.proposedCompletionAt).toLocaleString()}
                  </span>
                  <span>Submitted: {new Date(response.submittedAt).toLocaleString()}</span>
                  <span>Updated: {new Date(response.updatedAt).toLocaleString()}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm text-slate-600">{response.message}</p>
                <Button size="sm" variant="outline" onClick={() => setSelectedResponse(response)}>
                  Details
                </Button>
              </li>
            ))}
          </ul>
        )}
        {selectedResponse === null ? null : (
          <ResponseDetailPanel
            response={selectedResponse}
            onClose={() => setSelectedResponse(null)}
          />
        )}
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1 || meta?.hasPrev === false || query.isFetching}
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
            disabled={meta?.hasNext !== true || query.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
