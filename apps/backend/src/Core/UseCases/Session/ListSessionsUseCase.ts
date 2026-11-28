import type { Session } from '../../Domain/Session/Entities/Session.js';
import type { SessionStorePort } from '../../Ports/SessionStorePort.js';

export interface PublicSessionView {
  readonly id: string;
  readonly deviceType: 'WEB' | 'MOBILE';
  readonly ip: string;
  readonly userAgent: string;
  readonly createdAt: string;
  readonly lastActivityAt: string;
  readonly locale: 'EN' | 'RU';
}

export interface ListSessionsInput {
  readonly userId: string;
  readonly currentSessionId: string;
}

export interface ListSessionsDependencies {
  readonly sessionStore: SessionStorePort;
}

function toPublicSession(session: Session, currentSessionId: string): PublicSessionView {
  return {
    id: session.sessionId === currentSessionId ? 'current' : session.sessionId,
    deviceType: session.clientType,
    ip: session.ip,
    userAgent: session.userAgent,
    createdAt: session.createdAt,
    lastActivityAt: session.lastActivityAt,
    locale: session.locale,
  };
}

export class ListSessionsUseCase {
  constructor(private readonly dependencies: ListSessionsDependencies) {}

  async execute(input: ListSessionsInput): Promise<readonly PublicSessionView[]> {
    const sessions = await this.dependencies.sessionStore.listByUserId(input.userId);
    return sessions
      .slice()
      .sort((left, right) => right.lastActivityAt.localeCompare(left.lastActivityAt))
      .map((session) => toPublicSession(session, input.currentSessionId));
  }
}
