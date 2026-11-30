import Link from 'next/link';
import { redirect } from 'next/navigation';
import type * as React from 'react';
import { hasActiveSession } from '../../../shared/api/server-session';
import { ResponseList } from '../../../widgets/task-responses/ui/response-list';

export default async function MyResponsesPage(): Promise<React.JSX.Element> {
  if (!(await hasActiveSession())) {
    redirect('/login');
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">My responses</h1>
        <nav className="flex gap-4 text-sm text-slate-700">
          <Link className="underline" href="/tasks">
            Open tasks
          </Link>
          <Link className="underline" href="/tasks/mine">
            My tasks
          </Link>
          <Link className="underline" href="/agreements/mine">
            My agreements
          </Link>
        </nav>
      </div>
      <ResponseList />
    </main>
  );
}
