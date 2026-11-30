import Link from 'next/link';
import { redirect } from 'next/navigation';
import type * as React from 'react';
import { hasActiveSession } from '../../shared/api/server-session';
import { TaskList } from '../../widgets/tasks/ui/task-list';

export default async function TasksPage(): Promise<React.JSX.Element> {
  if (!(await hasActiveSession())) {
    redirect('/login');
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Tasks</h1>
        <Link className="text-sm text-slate-700 underline" href="/tasks/new">
          New task
        </Link>
      </div>
      <TaskList />
    </main>
  );
}
