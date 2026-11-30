import { ApplicationError } from '../../Shared/exceptions/application-error.js';
import type { Session } from '../entities/session.entity.js';

export function assertSessionOwnership(currentSession: Session, targetSession: Session): void {
  if (!currentSession.belongsTo(targetSession.userId)) {
    throw new ApplicationError('AUTH.FORBIDDEN', {
      reason: 'session-ownership',
      targetUserId: targetSession.userId,
    });
  }
}
