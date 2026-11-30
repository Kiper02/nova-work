import type { Session } from '../../domain/Session/entities/session.entity.js';
import type { SessionStorePort } from '../../ports/session-store.port.js';

export interface RevokeSessionInput {
  readonly currentSession: Session;
  readonly publicSessionId: string;
}

export interface RevokeSessionDependencies {
  readonly sessionStore: SessionStorePort;
}

export interface RevokeSessionResult {
  readonly revoked: true;
  readonly publicSessionId: string;
}
