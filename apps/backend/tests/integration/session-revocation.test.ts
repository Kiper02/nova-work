import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/main.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import {
  GlobalExceptionFilter,
  type ExceptionResponse,
} from '../../src/Presentation/Http/Filters/GlobalExceptionFilter.js';
import type {
  HttpRequestLike,
  RouteHandler,
  RouteResult,
} from '../../src/Presentation/Http/RouteRegistry.js';
import { registerSessionsModule } from '../../src/Modules/SessionsModule.js';
import { LocalizationService } from '../../src/Presentation/Http/Filters/LocalizationService.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { RedisLikeSessionStore } from '../../src/Infrastructure/Session/RedisSessionStore.js';

const filter = new GlobalExceptionFilter();
async function call(
  handler: RouteHandler | null,
  req: HttpRequestLike,
): Promise<RouteResult | ExceptionResponse> {
  if (handler === null) throw new Error('handler missing');
  try {
    return await handler(req);
  } catch (error) {
    const f = filter.handle(error, { headers: req.headers ?? {} });
    return { status: f.status, body: f.body };
  }
}

function register(config = loadConfiguration({ DEFAULT_LOCALE: 'EN' })) {
  const app = createApp(config);
  const localization = new LocalizationService({ defaultLocale: config.DEFAULT_LOCALE });
  const dispatcher = new PostCommitDispatcher();
  const unitOfWork = new TypeOrmLikeUnitOfWorkAdapter(dispatcher);
  const sessionStore = new RedisLikeSessionStore();
  const context = {
    config,
    routes: app.routes,
    logger: app.logger,
    localization,
    dispatcher,
    unitOfWork,
    sessionStore,
  } as unknown as Parameters<typeof registerSessionsModule>[0];
  registerSessionsModule(context);
  return { app, sessionStore };
}

async function seed(sessionStore: RedisLikeSessionStore) {
  const now = Date.now();
  await sessionStore.save({
    sessionId: 'sess-current',
    userId: 'user-1',
    expiresAt: new Date(now + 60_000).toISOString(),
    createdAt: new Date(now).toISOString(),
    lastActivityAt: new Date(now).toISOString(),
    ip: '1.1.1.1',
    userAgent: 'a',
    clientType: 'WEB',
    locale: 'EN',
  });
  await sessionStore.save({
    sessionId: 'sess-other',
    userId: 'user-1',
    expiresAt: new Date(now + 60_000).toISOString(),
    createdAt: new Date(now).toISOString(),
    lastActivityAt: new Date(now).toISOString(),
    ip: '2.2.2.2',
    userAgent: 'b',
    clientType: 'MOBILE',
    locale: 'EN',
  });
  await sessionStore.save({
    sessionId: 'sess-foreign',
    userId: 'user-2',
    expiresAt: new Date(now + 60_000).toISOString(),
    createdAt: new Date(now).toISOString(),
    lastActivityAt: new Date(now).toISOString(),
    ip: '3.3.3.3',
    userAgent: 'c',
    clientType: 'WEB',
    locale: 'EN',
  });
}

describe('session revocation integration', () => {
  it('revokes owned session immediately and keeps current session valid', async () => {
    const { app, sessionStore } = register();
    await seed(sessionStore);
    const revoke = app.routes.match('DELETE', '/api/v1/auth/sessions/sess-other');
    const result = await call(revoke, {
      method: 'DELETE',
      url: '/api/v1/auth/sessions/sess-other',
      headers: { 'x-session-id': 'sess-current' },
      cookies: {},
      body: undefined,
    });
    expect(result.status).toBe(200);
    expect(await sessionStore.findById('sess-other')).toBeNull();
    expect(await sessionStore.findById('sess-current')).not.toBeNull();
  });

  it('rejects cross-user revocation', async () => {
    const { app, sessionStore } = register();
    await seed(sessionStore);
    const revoke = app.routes.match('DELETE', '/api/v1/auth/sessions/sess-foreign');
    const result = await call(revoke, {
      method: 'DELETE',
      url: '/api/v1/auth/sessions/sess-foreign',
      headers: { 'x-session-id': 'sess-current' },
      cookies: {},
      body: undefined,
    });
    expect(result.status).toBe(403);
    expect(await sessionStore.findById('sess-foreign')).not.toBeNull();
  });
});
