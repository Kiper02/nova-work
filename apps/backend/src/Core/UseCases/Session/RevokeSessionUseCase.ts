import { ApplicationError } from '../../Domain/Shared/Exceptions/ApplicationError.js';
import type { Session } from '../../Domain/Session/Entities/Session.js';
import type { SessionStorePort } from '../../Ports/SessionStorePort.js';
import { assertSessionOwnership } from '../../Domain/Session/Services/SessionOwnership.js';

export interface RevokeSessionInput {
  readonly currentSession: Session;
  readonly targetSessionId: string;
}

export interface RevokeSessionDependencies {
  readonly sessionStore: SessionStorePort;
}

export interface RevokeSessionResult {
  readonly revoked: true;
  readonly targetSessionId: string;
}

export class RevokeSessionUseCase {
  constructor(private readonly dependencies: RevokeSessionDependencies) {}

  async execute(input: RevokeSessionInput): Promise<RevokeSessionResult> {
    if (input.targetSessionId === input.currentSession.sessionId) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'sessionId',
        reason: 'current-session-revoke-use-logout',
      });
    }

    const target = await this.dependencies.sessionStore.findById(input.targetSessionId);
    if (target === null) {
      throw new ApplicationError('SYSTEM.NOT_FOUND', {
        resource: 'session',
        sessionId: input.targetSessionId,
      });
    }

    assertSessionOwnership(input.currentSession, target);

    const revoked = await this.dependencies.sessionStore.revoke(input.targetSessionId);
    if (!revoked) {
      throw new ApplicationError('SYSTEM.NOT_FOUND', {
        resource: 'session',
        sessionId: input.targetSessionId,
      });
    }

    return {
      revoked: true,
      targetSessionId: input.targetSessionId,
    };
  }
}
