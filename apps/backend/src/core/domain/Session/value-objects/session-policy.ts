import type { Session } from '../entities/session.entity.js';

export class SessionPolicyService {
  isActive(session: Session, now: Date = new Date()): boolean {
    return session.isActive(now);
  }

  requiresCsrf(session: Session): boolean {
    return session.requiresCsrf();
  }
}
