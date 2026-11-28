import type { AppContext } from '../../../Modules/AppContext.js';
import type { HttpRequestLike } from '../RouteRegistry.js';
import type { Session } from '../../../Core/Domain/Session/Entities/Session.js';

export type RequireSessionSignature = (
  context: AppContext,
  request: HttpRequestLike,
) => Promise<Session>;

export type SessionResolver = RequireSessionSignature;

type GuardModule = typeof import('../Guards/SessionGuard.js');

export const requireSessionResolver: SessionResolver = async (context, request) => {
  const guard: GuardModule = await import('../Guards/SessionGuard.js');
  return guard.requireSession(context, request);
};
