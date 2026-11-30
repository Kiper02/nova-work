import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { isPublicSessionId, toPublicSessionId } from '../../domain/Session/value-objects/public-session-id.js';
import { assertSessionOwnership } from '../../domain/Session/services/session-ownership.js';
import type {
  RevokeSessionInput,
  RevokeSessionDependencies,
  RevokeSessionResult,
} from './revoke-session.use-case.types.js';

export type {
  RevokeSessionInput,
  RevokeSessionDependencies,
  RevokeSessionResult,
} from './revoke-session.use-case.types.js';

export class RevokeSessionUseCase {
  constructor(private readonly dependencies: RevokeSessionDependencies) {}

  async execute(input: RevokeSessionInput): Promise<RevokeSessionResult> {
    if (!isPublicSessionId(input.publicSessionId)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'sessionId',
        reason: 'invalid-public-reference',
      });
    }
    if (toPublicSessionId(input.currentSession.sessionId) === input.publicSessionId) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'sessionId',
        reason: 'current-session-revoke-use-logout',
      });
    }

    const sessions = await this.dependencies.sessionStore.listByUserId(input.currentSession.userId);
    const target = sessions.find(
      (session) => toPublicSessionId(session.sessionId) === input.publicSessionId,
    );
    if (target === undefined) {
      throw new ApplicationError('AUTH.FORBIDDEN', { reason: 'session-ownership' });
    }
    assertSessionOwnership(input.currentSession, target);

    const revoked = await this.dependencies.sessionStore.revoke(target.sessionId);
    if (!revoked) {
      throw new ApplicationError('SYSTEM.NOT_FOUND', {
        resource: 'session',
        publicSessionId: input.publicSessionId,
      });
    }

    return { revoked: true, publicSessionId: input.publicSessionId };
  }
}
