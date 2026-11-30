import { redirect } from 'next/navigation';
import type * as React from 'react';
import { hasActiveSession } from '../../shared/api/server-session';
import { ProfileView } from '../../widgets/profile/ui/profile-view';

export default async function ProfilePage(): Promise<React.JSX.Element> {
  if (!(await hasActiveSession())) {
    redirect('/login');
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="mb-6 text-2xl font-semibold">Account</h1>
      <ProfileView />
    </main>
  );
}
