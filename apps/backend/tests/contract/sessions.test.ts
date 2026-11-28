import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/main.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import { registerSessionsModule } from '../../src/Modules/SessionsModule.js';
import { LocalizationService } from '../../src/Presentation/Http/Filters/LocalizationService.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { RedisLikeSessionStore } from '../../src/Infrastructure/Session/RedisSessionStore.js';

function makeConfig() {
  return loadConfiguration({ DEFAULT_LOCALE: 'EN' });
}

function makeContext(config = makeConfig()) {
  const app = createApp(config);
  const localization = new LocalizationService({ defaultLocale: config.DEFAULT_LOCALE });
  const dispatcher = new PostCommitDispatcher();
  const unitOfWork = new TypeOrmLikeUnitOfWorkAdapter(dispatcher);
  const sessionStore = new RedisLikeSessionStore();
  return { app, config, localization, dispatcher, unitOfWork, sessionStore };
}

describe('sessions contract', () => {
  it('lists sessions without raw session id for current session', async () => {
    const { app, config, localization, dispatcher, unitOfWork, sessionStore } = makeContext();
    registerSessionsModule({
      config,
      routes: app.routes,
      logger: app.logger,
      localization,
      dispatcher,
      unitOfWork,
      sessionStore,
    } as unknown as Parameters<typeof registerSessionsModule>[0]);

    await sessionStore.save({
      sessionId: 'sess-current',
      userId: 'user-1',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      ip: '127.0.0.1',
      userAgent: 'agent',
      clientType: 'WEB',
      locale: 'EN',
    });
    await sessionStore.save({
      sessionId: 'sess-other',
      userId: 'user-1',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      ip: '127.0.0.2',
      userAgent: 'agent2',
      clientType: 'MOBILE',
      locale: 'EN',
    });

    const handler = app.routes.match('GET', '/api/v1/auth/sessions');
    expect(handler).not.toBeNull();
    const result = await handler!({
      method: 'GET',
      url: '/api/v1/auth/sessions',
      headers: { 'x-session-id': 'sess-current' },
      cookies: {},
      body: undefined,
    });
    expect(result.status).toBe(200);
    const sessions = (result.body as { sessions: Array<Record<string, unknown>> }).sessions;
    expect(sessions).toHaveLength(2);
    expect(sessions.some((s) => s.id === 'current')).toBe(true);
    expect(sessions.some((s) => s.id === 'sess-other')).toBe(true);
    expect(sessions.every((s) => s.id !== 'sess-current')).toBe(true);
  });

  it('revokes owned session by path id', async () => {
    const { app, config, localization, dispatcher, unitOfWork, sessionStore } = makeContext();
    registerSessionsModule({
      config,
      routes: app.routes,
      logger: app.logger,
      localization,
      dispatcher,
      unitOfWork,
      sessionStore,
    } as unknown as Parameters<typeof registerSessionsModule>[0]);
    await sessionStore.save({
      sessionId: 'sess-current',
      userId: 'user-1',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      ip: '1',
      userAgent: 'a',
      clientType: 'WEB',
      locale: 'EN',
    });
    await sessionStore.save({
      sessionId: 'sess-target',
      userId: 'user-1',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      ip: '2',
      userAgent: 'b',
      clientType: 'MOBILE',
      locale: 'EN',
    });

    const handler = app.routes.match('DELETE', '/api/v1/auth/sessions/sess-target');
    expect(handler).not.toBeNull();
    const result = await handler!({
      method: 'DELETE',
      url: '/api/v1/auth/sessions/sess-target',
      headers: { 'x-session-id': 'sess-current' },
      cookies: {},
      body: undefined,
    });
    expect(result.status).toBe(200);
    expect(await sessionStore.findById('sess-target')).toBeNull();
  });
});
