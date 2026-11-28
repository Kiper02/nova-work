import type { JsonValue } from '../../../Core/Domain/Shared/Enums/ErrorCode.js';
import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { AppContext } from '../../../Modules/AppContext.js';
import type { HttpRequestLike, RouteResult } from '../RouteRegistry.js';
import { ListSessionsUseCase } from '../../../Core/UseCases/Session/ListSessionsUseCase.js';
import { RevokeSessionUseCase } from '../../../Core/UseCases/Session/RevokeSessionUseCase.js';
import { requireSession } from '../Guards/SessionGuard.js';

function asBody(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value)) as JsonValue;
}

function pathSessionId(url: string): string {
  const pathname = url.split('?')[0] ?? '';
  const segments = pathname.split('/').filter((segment) => segment.length > 0);
  const last = segments[segments.length - 1];
  if (last === undefined || last === 'sessions') {
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
      field: 'sessionId',
      reason: 'missing',
    });
  }
  return decodeURIComponent(last);
}

export function registerSessionsController(context: AppContext): void {
  const listSessions = new ListSessionsUseCase({ sessionStore: context.sessionStore });
  const revokeSession = new RevokeSessionUseCase({ sessionStore: context.sessionStore });

  context.routes.register(
    'GET',
    '/api/v1/auth/sessions',
    async (request: HttpRequestLike): Promise<RouteResult> => {
      const session = await requireSession(context, request);
      const sessions = await listSessions.execute({
        userId: session.userId,
        currentSessionId: session.sessionId,
      });
      return { status: 200, body: asBody({ sessions }) };
    },
  );

  context.routes.register(
    'DELETE',
    '/api/v1/auth/sessions/:id',
    async (request: HttpRequestLike): Promise<RouteResult> => {
      const session = await requireSession(context, request);
      const targetSessionId = pathSessionId(request.url);
      const result = await revokeSession.execute({
        currentSession: session,
        targetSessionId,
      });
      return { status: 200, body: asBody(result) };
    },
  );
}
