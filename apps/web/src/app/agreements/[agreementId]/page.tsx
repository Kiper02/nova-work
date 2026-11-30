import Link from 'next/link';
import { redirect } from 'next/navigation';
import type * as React from 'react';
import { hasActiveSession } from '../../../shared/api/server-session';
import { AgreementReview } from '../../../widgets/agreements/ui/agreement-review';

export default async function AgreementPage({
  params,
}: Readonly<{ params: Promise<{ agreementId: string }> }>): Promise<React.JSX.Element> {
  if (!(await hasActiveSession())) {
    redirect('/login');
  }
  const { agreementId } = await params;

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Agreement</h1>
        <Link className="text-sm text-slate-700 underline" href="/tasks">
          Tasks
        </Link>
      </div>
      <AgreementReview agreementId={agreementId} />
    </main>
  );
}
