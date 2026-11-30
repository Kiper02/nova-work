'use client';

import Link from 'next/link';
import type * as React from 'react';
import { useLogout, useProfile } from '../../../features/auth/model/use-auth';
import { useRevokeSession, useSessions } from '../../../features/sessions/api/use-sessions';
import { Button, buttonVariants } from '../../../shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../shared/ui/card';
import { SessionList } from '../../sessions/ui/session-list';

export function ProfileView(): React.JSX.Element {
  const profile = useProfile();
  const logout = useLogout();
  const sessions = useSessions();
  const revoke = useRevokeSession();

  if (profile.isPending) {
    return <p className="text-sm text-slate-500">Loading profile…</p>;
  }

  if (profile.isError || profile.data === undefined) {
    return <p className="text-sm text-red-600">Unable to load profile.</p>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Current authenticated user</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-slate-700">Email: {profile.data.email}</p>
          <p className="text-sm text-slate-700">Locale: {profile.data.locale}</p>
          <div className="flex gap-2">
            <Link className={buttonVariants({ variant: 'secondary' })} href="/beneficiaries">
              Beneficiaries
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                logout.mutate();
              }}
            >
              Log out
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>Devices with access to your account</CardDescription>
        </CardHeader>
        <CardContent>
          {sessions.isPending ? (
            <p className="text-sm text-slate-500">Loading sessions…</p>
          ) : sessions.isError || sessions.data === undefined ? (
            <p className="text-sm text-red-600">Unable to load sessions.</p>
          ) : (
            <SessionList
              sessions={sessions.data}
              onRevoke={(sessionId) => {
                revoke.mutate(sessionId);
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
