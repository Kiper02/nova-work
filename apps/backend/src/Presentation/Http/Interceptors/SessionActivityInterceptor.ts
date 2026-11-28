import type { AppContext } from '../../../Modules/AppContext.js';
import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { HttpRequestLike, RouteHandler } from '../RouteRegistry.js';
import type { Session } from '../../../Core/Domain/Session/Entities/Session.js';
import { requireSession } from '../Guards/SessionGuard.js';

const sessionsByRequest = new WeakMap<HttpRequestLike, Session>();

export function getRequestSession(request: HttpRequestLike): Session | undefined {
  return sessionsByRequest.get(request);
}

export class SessionActivityMiddleware {
  constructor(private readonly context: AppContext) {}

  wrap(handler: RouteHandler): RouteHandler {
    return async (request: HttpRequestLike) => {
      const session = await requireSession(this.context, request);
      const expiresAt = new Date(
        Date.now() + this.context.config.SESSION_TTL_SECONDS * 1000,
      ).toISOString();
      const touched = await this.context.sessionStore.touch(session.sessionId, expiresAt);
      if (touched === null) {
        throw new ApplicationError('AUTH.SESSION_EXPIRED');
      }
      sessionsByRequest.set(request, touched);
      return handler(request);
    };
  }
}
