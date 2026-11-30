import { PaginatedResult } from '../../domain/Shared/value-objects/paginated-result.js';
import type { Session } from '../../domain/Session/entities/session.entity.js';
import { toPublicSessionId } from '../../domain/Session/value-objects/public-session-id.js';
import type {
  PublicSessionView,
  ListSessionsInput,
  ListSessionsDependencies,
} from './list-sessions.use-case.types.js';

export type {
  PublicSessionView,
  ListSessionsInput,
  ListSessionsDependencies,
} from './list-sessions.use-case.types.js';

function toPublicSession(session: Session): PublicSessionView {
  return {
    id: toPublicSessionId(session.sessionId),
    deviceType: session.clientType,
    ip: session.ip,
    userAgent: session.userAgent,
    createdAt: session.createdAt,
    lastActivityAt: session.lastActivityAt,
  };
}

export class ListSessionsUseCase {
  constructor(private readonly dependencies: ListSessionsDependencies) {}

  async execute(input: ListSessionsInput): Promise<PaginatedResult<PublicSessionView>> {
    const sessions = await this.dependencies.sessionStore.listByUserId(input.userId);
    const ordered = sessions
      .slice()
      .sort((left, right) => right.lastActivityAt.localeCompare(left.lastActivityAt))
      .map(toPublicSession);
    return new PaginatedResult(
      ordered.slice(input.pagination.skip, input.pagination.skip + input.pagination.take),
      ordered.length,
      input.pagination,
    );
  }
}
