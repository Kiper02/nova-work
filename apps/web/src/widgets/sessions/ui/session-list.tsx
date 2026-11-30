'use client';

import type { PublicSessionDto } from '@shared/dto/session';
import type * as React from 'react';
import { Button } from '../../../shared/ui/button';

export interface SessionListProps {
  readonly sessions: readonly PublicSessionDto[];
  readonly onRevoke: (sessionId: string) => void | Promise<void>;
  readonly currentSessionId?: string;
}

export function SessionList({
  sessions,
  onRevoke,
  currentSessionId,
}: SessionListProps): React.JSX.Element {
  if (sessions.length === 0) {
    return <p className="text-sm text-slate-500">No active sessions.</p>;
  }

  return (
    <ul className="divide-y divide-slate-200">
      {sessions.map((session) => {
        const isCurrent = session.id === currentSessionId;
        return (
          <li className="flex items-center justify-between gap-4 py-3" key={session.id}>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900">
                {session.deviceType} · {session.ip}
              </p>
              <p className="truncate text-xs text-slate-500">{session.userAgent}</p>
              <p className="text-xs text-slate-400">
                Last activity: {new Date(session.lastActivityAt).toLocaleString()}
              </p>
            </div>
            <Button
              disabled={isCurrent}
              size="sm"
              variant="outline"
              onClick={() => {
                void onRevoke(session.id);
              }}
            >
              {isCurrent ? 'Current' : 'Revoke'}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
