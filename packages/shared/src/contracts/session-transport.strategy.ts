export type SessionTransportKind = 'COOKIE' | 'HEADER';

export interface SessionRequestLike {
  readonly headers: Readonly<Record<string, string | undefined>>;
  readonly cookies?: Readonly<Record<string, string | undefined>>;
}

export interface SessionCookieGrant {
  readonly name: string;
  readonly value: string;
  readonly httpOnly: true;
  readonly secure: boolean;
  readonly sameSite: 'Strict' | 'Lax';
  readonly path: '/';
}

export interface SessionGrant {
  readonly transport: SessionTransportKind;
  readonly sessionId?: string;
  readonly cookie?: SessionCookieGrant;
}

export interface SessionTransportStrategy {
  readonly kind: SessionTransportKind;
  readSessionId(request: SessionRequestLike): string | null;
  issue(sessionId: string): SessionGrant;
}
