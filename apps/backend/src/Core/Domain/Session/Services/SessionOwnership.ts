import { ApplicationError } from '../../Shared/Exceptions/ApplicationError.js';
import type { Session } from '../Entities/Session.js';

export function assertSessionOwnership(currentSession: Session, targetSession: Session): void {
  if (currentSession.userId !== targetSession.userId) {
    throw new ApplicationError('AUTH.FORBIDDEN', {
      reason: 'session-ownership',
      targetUserId: targetSession.userId,
    });
  }
}
