import { describe, expect, it, vi } from 'vitest';
import type { AppContext } from '../../src/Modules/AppContext.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import { LocalizationService } from '../../src/Presentation/Http/Filters/LocalizationService.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import { RouteRegistry, type HttpRequestLike } from '../../src/Presentation/Http/RouteRegistry.js';
import { LoggerService } from '../../src/Infrastructure/Logging/LoggerService.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { CookieSessionExtractor } from '../../src/Presentation/Http/Guards/CookieSessionExtractor.js';
import { HeaderSessionExtractor } from '../../src/Presentation/Http/Guards/HeaderSessionExtractor.js';
import { SessionExtractorFactory } from '../../src/Presentation/Http/Guards/SessionExtractorFactory.js';
import type { SessionStorePort } from '../../src/Core/Ports/SessionStorePort.js';
import { createSession } from '../../src/Core/Domain/Session/Entities/Session.js';
import { csrfTokenForSession } from '../../src/Presentation/Http/Guards/CsrfGuard.js';
import { requireSession } from '../../src/Presentation/Http/Guards/SessionGuard.js';
import {
  serializeClearedSessionCookie,
  serializeSessionCookie,
  sessionCookieOptions,
} from '../../src/Presentation/Http/Guards/CookieOptions.js';
import { RedisLikeSessionStore } from '../../src/Infrastructure/Session/RedisSessionStore.js';

function context(store: SessionStorePort): AppContext {
  const config = loadConfiguration({ COOKIE_SECURE: 'true' });
  return {
    config,
    routes: new RouteRegistry(),
    logger: new LoggerService(),
    localization: new LocalizationService({ defaultLocale: config.DEFAULT_LOCALE }),
    dispatcher: new PostCommitDispatcher(),
    unitOfWork: new TypeOrmLikeUnitOfWorkAdapter(),
    sessionStore: store,
  };
}

function request(
  method: string,
  headers: Readonly<Record<string, string>> = {},
  cookies: Readonly<Record<string, string>> = {},
): HttpRequestLike {
  return { method, url: '/api/v1/auth/me', headers, cookies, body: undefined };
}

function session(sessionId = 'opaque-session-id') {
  return createSession({
    sessionId,
    userId: 'user-1',
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    locale: 'EN',
    device: { ip: '127.0.0.1', userAgent: 'test-agent', clientType: 'WEB', locale: 'EN' },
  });
}

async function expectExpired(promise: Promise<unknown>): Promise<void> {
  try {
    await promise;
  } catch (error) {
    expect(Reflect.get(error as object, 'code')).toBe('AUTH.SESSION_EXPIRED');
    return;
  }
  throw new Error('expected AUTH.SESSION_EXPIRED');
}

describe('session transport contract', () => {
  it('extracts web identifiers only from cookies and mobile identifiers only from headers', () => {
    const cookie = new CookieSessionExtractor().extract(
      request('GET', { 'x-session-id': 'header-id' }, { nova_session: 'cookie-id' }),
    );
    expect(cookie).toMatchObject({ sessionId: 'cookie-id', clientType: 'WEB' });

    const header = new HeaderSessionExtractor().extract(
      request('GET', { 'X-Session-Id': 'header-id' }, { nova_session: 'cookie-id' }),
    );
    expect(header).toMatchObject({ sessionId: 'header-id', clientType: 'MOBILE' });

    const bearer = new HeaderSessionExtractor().extract(
      request('GET', { authorization: 'Bearer bearer-id' }),
    );
    expect(bearer.sessionId).toBe('bearer-id');
  });

  it('resolves one strategy for either transport and reads the CSRF header for web', () => {
    const factory = new SessionExtractorFactory();
    const web = factory.extract(
      request('POST', { 'x-csrf-token': 'csrf-token' }, { nova_session: 'cookie-id' }),
    );
    expect(web).toEqual({
      sessionId: 'cookie-id',
      clientType: 'WEB',
      csrfToken: 'csrf-token',
    });
    const mobile = factory.extract(request('POST', { 'x-session-id': 'header-id' }));
    expect(mobile).toEqual({ sessionId: 'header-id', clientType: 'MOBILE', csrfToken: null });
  });

  it('serializes safe web cookie options', () => {
    const options = sessionCookieOptions(loadConfiguration({ COOKIE_SECURE: 'true' }));
    const serialized = serializeSessionCookie(options, 'opaque-id');
    expect(serialized).toContain('nova_session=opaque-id');
    expect(serialized).toContain('HttpOnly');
    expect(serialized).toContain('Secure');
    expect(serialized).toContain('SameSite=Strict');
    expect(serialized).toContain('Path=/');
    expect(serializeClearedSessionCookie(options)).toContain('Max-Age=0');
  });

  it('rejects missing, tampered and expired identifiers', async () => {
    const store = new RedisLikeSessionStore();
    const app = context(store);
    await store.save(session('valid-id'));

    await expectExpired(requireSession(app, request('GET', {}, {})));
    await expectExpired(requireSession(app, request('GET', {}, { nova_session: 'tampered-id' })));

    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
      const expiring = session('expiring-id');
      await store.save(expiring);
      vi.advanceTimersByTime(3601_000);
      await expectExpired(
        requireSession(app, request('GET', {}, { nova_session: expiring.sessionId })),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('enforces CSRF on web mutations and exempts mobile header requests', async () => {
    const store = new RedisLikeSessionStore();
    const app = context(store);
    const current = session();
    await store.save(current);
    const csrfToken = csrfTokenForSession(current);

    await expectExpired(
      requireSession(app, request('POST', {}, { nova_session: current.sessionId })),
    );
    await expectExpired(
      requireSession(
        app,
        request('POST', { 'x-csrf-token': 'wrong' }, { nova_session: current.sessionId }),
      ),
    );
    const web = await requireSession(
      app,
      request('POST', { 'x-csrf-token': csrfToken }, { nova_session: current.sessionId }),
    );
    expect(web.sessionId).toBe(current.sessionId);

    const mobileSession = createSession({
      sessionId: 'mobile-id',
      userId: 'user-1',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      locale: 'EN',
      device: { ip: '127.0.0.1', userAgent: 'mobile-agent', clientType: 'MOBILE', locale: 'EN' },
    });
    await store.save(mobileSession);
    const mobile = await requireSession(
      app,
      request('POST', { 'x-session-id': mobileSession.sessionId }),
    );
    expect(mobile.clientType).toBe('MOBILE');
  });
});
