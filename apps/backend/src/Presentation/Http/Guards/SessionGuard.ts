import type { AppContext } from '../../../Modules/AppContext.js';
import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { HttpRequestLike } from '../RouteRegistry.js';
import { SessionExtractorFactory } from './SessionExtractorFactory.js';
import { isSessionActive, type Session } from '../../../Core/Domain/Session/Entities/Session.js';
import { assertCsrfAllowed } from './CsrfGuard.js';

export async function requireSession(
  context: AppContext,
  request: HttpRequestLike,
): Promise<Session> {
  const extracted = new SessionExtractorFactory(context.config.SESSION_COOKIE_NAME).extract({
    headers: request.headers,
    cookies: request.cookies,
  });
  if (extracted.sessionId === null) {
    throw new ApplicationError('AUTH.SESSION_EXPIRED');
  }
  const session = await context.sessionStore.findById(extracted.sessionId);
  if (session === null || !isSessionActive(session)) {
    throw new ApplicationError('AUTH.SESSION_EXPIRED');
  }
  assertCsrfAllowed(request, session, extracted);
  return session;
}
