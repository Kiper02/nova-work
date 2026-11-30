'use client';

import { PERSONAL_PAGE_SIZE, TASK_STATUSES, type TaskStatus } from '@shared/constants/index';
import Link from 'next/link';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import type { TaskEntityView } from '../../../entities/task/api/task.mapper';
import {
  useCancelTask,
  useCloseTask,
  useMyTasks,
  usePublishTask,
  useTask,
  useTasks,
} from '../../../features/tasks/api/use-tasks';
import { apiErrorMessage } from '../../../shared/api/api-error';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';

type TaskListScope = 'open' | 'mine';

export interface TaskListProps {
  readonly mode?: 'all' | 'mine';
  readonly initialStatus?: TaskStatus;
}

function TaskDetailPanel({
  taskId,
  onClose,
}: {
  readonly taskId: string;
  readonly onClose: () => void;
}): React.JSX.Element {
  const taskQuery = useTask(taskId);

  if (taskQuery.isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Task unavailable</CardTitle>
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

  const task = taskQuery.data;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Task details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {task === undefined ? (
          <p className="text-sm text-slate-500">Loading task…</p>
        ) : (
          <>
            <p className="text-sm font-medium text-slate-900">{task.title}</p>
            <p className="whitespace-pre-wrap text-sm text-slate-700">{task.description}</p>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
              <span>Status: {task.status}</span>
              <span>Category: {task.category}</span>
              <span>
                Budget: {(task.budgetMinor / 100).toFixed(2)} {task.currency}
              </span>
              <span>Deadline: {new Date(task.deadlineAt).toLocaleString()}</span>
              <span>Owner: {task.ownerId}</span>
              {task.responseCount === null ? null : <span>Responses: {task.responseCount}</span>}
              {task.publishedAt === null ? null : (
                <span>Published: {new Date(task.publishedAt).toLocaleString()}</span>
              )}
              <span>Created: {new Date(task.createdAt).toLocaleString()}</span>
              <span>Updated: {new Date(task.updatedAt).toLocaleString()}</span>
            </div>
            {task.responseCount === null ? null : (
              <Link
                className="inline-block text-sm text-slate-700 underline"
                href={`/tasks/${encodeURIComponent(task.id)}/responses`}
              >
                Review responses
              </Link>
            )}
          </>
        )}
        <Button size="sm" variant="outline" onClick={onClose}>
          Close
        </Button>
      </CardContent>
    </Card>
  );
}

export function TaskList({ mode = 'all', initialStatus }: TaskListProps): React.JSX.Element {
  const [scope, setScope] = useState<TaskListScope>(mode === 'mine' ? 'mine' : 'open');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>(initialStatus ?? '');
  const [page, setPage] = useState(1);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const pagination = { page, limit: PERSONAL_PAGE_SIZE };
  const myFilters = {
    ...pagination,
    ...(statusFilter === '' ? {} : { status: statusFilter }),
  };
  const openTasks = useTasks(pagination, scope === 'open');
  const myTasks = useMyTasks(myFilters, scope === 'mine');
  const publish = usePublishTask();
  const close = useCloseTask();
  const cancel = useCancelTask();
  const active = scope === 'open' ? openTasks : myTasks;
  const tasks = active.data?.data ?? [];
  const meta = active.data?.meta;
  const busy = publish.isPending || close.isPending || cancel.isPending;

  useEffect(() => {
    if (active.isError) {
      showApiErrorToast(active.error);
    }
  }, [active.isError, active.error]);

  function switchScope(next: TaskListScope): void {
    setScope(next);
    setStatusFilter('');
    setPage(1);
    setSelectedTaskId(null);
  }

  function changeStatus(value: string): void {
    setStatusFilter(TASK_STATUSES.find((status) => status === value) ?? '');
    setPage(1);
    setSelectedTaskId(null);
  }

  function renderActions(task: TaskEntityView): React.JSX.Element | null {
    if (scope !== 'mine') {
      return null;
    }
    if (task.status === 'DRAFT') {
      return (
        <div className="flex gap-2">
          <Button size="sm" disabled={busy} onClick={() => publish.mutate(task.id)}>
            Publish
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => cancel.mutate(task.id)}
          >
            Cancel
          </Button>
        </div>
      );
    }
    if (task.status === 'OPEN') {
      return (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => close.mutate(task.id)}>
            Close
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => cancel.mutate(task.id)}
          >
            Cancel
          </Button>
        </div>
      );
    }
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{scope === 'open' ? 'Open tasks' : 'My tasks'}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {mode === 'all' ? (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={scope === 'open' ? 'default' : 'outline'}
              onClick={() => switchScope('open')}
            >
              Open tasks
            </Button>
            <Button
              size="sm"
              variant={scope === 'mine' ? 'default' : 'outline'}
              onClick={() => switchScope('mine')}
            >
              My tasks
            </Button>
          </div>
        ) : null}
        {scope === 'mine' ? (
          <label
            className="flex flex-col gap-1 text-sm text-slate-600"
            htmlFor="task-status-filter"
          >
            Status
            <select
              className="flex h-10 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              id="task-status-filter"
              onChange={(event) => changeStatus(event.target.value)}
              value={statusFilter}
            >
              <option value="">All statuses</option>
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {active.isError ? (
          <p className="text-sm text-red-600">{apiErrorMessage(active.error)}</p>
        ) : null}
        <p className="text-sm text-slate-500">
          Total: {meta?.total ?? 0} · Page {meta?.page ?? page} of {meta?.totalPages ?? 1}
        </p>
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
                  <span>Owner: {task.ownerId}</span>
                  {task.responseCount === null ? null : (
                    <span>Responses: {task.responseCount}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setSelectedTaskId(task.id)}>
                    Details
                  </Button>
                  {renderActions(task)}
                </div>
              </li>
            ))}
          </ul>
        )}
        {selectedTaskId === null ? null : (
          <TaskDetailPanel taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
        )}
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1 || meta?.hasPrev === false || active.isFetching}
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
            disabled={meta?.hasNext !== true || active.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
