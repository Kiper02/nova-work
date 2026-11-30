import type { Session } from '../domain/Session/entities/session.entity.js';

export abstract class SessionStorePort {
  abstract save(session: Session): Promise<void>;
  abstract findById(sessionId: string): Promise<Session | null>;
  abstract touch(sessionId: string, expiresAt: string): Promise<Session | null>;
  abstract revoke(sessionId: string): Promise<boolean>;
  abstract listByUserId(userId: string): Promise<readonly Session[]>;
}
