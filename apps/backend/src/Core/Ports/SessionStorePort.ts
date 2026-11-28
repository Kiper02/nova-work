import type { Session } from '../Domain/Session/Entities/Session.js';

export interface SessionStorePort {
  save(session: Session): Promise<void>;
  findById(sessionId: string): Promise<Session | null>;
  touch(sessionId: string, expiresAt: string): Promise<Session | null>;
  revoke(sessionId: string): Promise<boolean>;
  listByUserId(userId: string): Promise<readonly Session[]>;
}
