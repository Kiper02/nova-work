import type { SessionTransport } from '../../features/sessions/api/revoke-session.js';
import { listSessions, revokeSession } from '../../features/sessions/api/revoke-session.js';

export interface SessionListItem {
  readonly id: string;
  readonly deviceType: 'WEB' | 'MOBILE';
  readonly ip: string;
  readonly userAgent: string;
  readonly createdAt: string;
  readonly lastActivityAt: string;
  readonly locale: 'EN' | 'RU';
}

export interface SessionsScreenModel {
  readonly title: string;
  readonly sessions: readonly SessionListItem[];
  readonly loading: boolean;
  readonly error: string | null;
}

export function createInitialSessionsScreenModel(): SessionsScreenModel {
  return {
    title: 'Active sessions',
    sessions: [],
    loading: false,
    error: null,
  };
}

export async function loadSessionsScreenModel(
  transport: SessionTransport,
): Promise<SessionsScreenModel> {
  const response = await listSessions<{ readonly sessions: readonly SessionListItem[] }>(transport);
  return {
    title: 'Active sessions',
    sessions: response.sessions,
    loading: false,
    error: null,
  };
}

export async function revokeSessionFromScreen(
  transport: SessionTransport,
  sessionId: string,
): Promise<RevokeSessionResultView> {
  const result = await revokeSession(transport, sessionId);
  return {
    revoked: result.revoked,
    sessionId,
  };
}

export interface RevokeSessionResultView {
  readonly revoked: boolean;
  readonly sessionId: string;
}

export function renderSessionsScreen(model: SessionsScreenModel): string {
  const lines = [model.title];
  if (model.loading) {
    lines.push('Loading...');
    return lines.join('\n');
  }
  if (model.error !== null) {
    lines.push(`Error: ${model.error}`);
  }
  for (const session of model.sessions) {
    lines.push(`${session.id} ${session.deviceType} ${session.ip} ${session.lastActivityAt}`);
  }
  return lines.join('\n');
}
