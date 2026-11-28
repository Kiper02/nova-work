export interface SessionTransport {
  request<T>(
    path: string,
    init?: {
      readonly method?: string;
      readonly headers?: Readonly<Record<string, string>>;
      readonly body?: unknown;
    },
  ): Promise<T>;
}

export interface RevokeSessionResult {
  readonly revoked: boolean;
}

export async function revokeSession(
  transport: SessionTransport,
  sessionId: string,
): Promise<RevokeSessionResult> {
  return transport.request<RevokeSessionResult>(
    `/api/v1/auth/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: 'DELETE',
    },
  );
}

export async function listSessions<T>(transport: SessionTransport): Promise<T> {
  return transport.request<T>('/api/v1/auth/sessions', { method: 'GET' });
}
