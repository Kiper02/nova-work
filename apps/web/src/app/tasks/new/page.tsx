import { redirect } from 'next/navigation';
import type * as React from 'react';
import { hasActiveSession } from '../../../shared/api/server-session';
import { TaskForm } from '../../../widgets/tasks/ui/task-form';

export default async function NewTaskPage(): Promise<React.JSX.Element> {
  if (!(await hasActiveSession())) {
    redirect('/login');
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">New task</h1>
      <TaskForm />
    </main>
  );
}
