import Link from 'next/link';
import { redirect } from 'next/navigation';
import type * as React from 'react';
import { hasActiveSession } from '../../../../shared/api/server-session';
import { ResponseReview } from '../../../../widgets/task-responses/ui/response-review';

export default async function TaskResponsesPage({
  params,
}: Readonly<{ params: Promise<{ taskId: string }> }>): Promise<React.JSX.Element> {
  if (!(await hasActiveSession())) {
    redirect('/login');
  }
  const { taskId } = await params;

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Task responses</h1>
        <Link className="text-sm text-slate-700 underline" href="/tasks">
          Tasks
        </Link>
      </div>
      <ResponseReview taskId={taskId} />
    </main>
  );
}
