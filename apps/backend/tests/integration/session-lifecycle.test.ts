import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppContext } from '../../src/Modules/AppContext.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import { GlobalExceptionFilter } from '../../src/Presentation/Http/Filters/GlobalExceptionFilter.js';
import type { JsonValue } from '../../src/Core/Domain/Shared/Enums/ErrorCode.js';
import { LocalizationService } from '../../src/Presentation/Http/Filters/LocalizationService.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import {
  RouteRegistry,
  type HttpRequestLike,
  type RouteResult,
} from '../../src/Presentation/Http/RouteRegistry.js';
import { LoggerService } from '../../src/Infrastructure/Logging/LoggerService.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { registerAuthModule } from '../../src/Modules/AuthModule.js';
import { RedisLikeSessionStore } from '../../src/Infrastructure/Session/RedisSessionStore.js';
import { registerUsersModule } from '../../src/Modules/UsersModule.js';

function createContext(): AppContext {
  const config = loadConfiguration({ SESSION_TTL_SECONDS: '3600', COOKIE_SECURE: 'false' });
  const context: AppContext = {
    config,
    routes: new RouteRegistry(),
    logger: new LoggerService(),
    localization: new LocalizationService({ defaultLocale: config.DEFAULT_LOCALE }),
    dispatcher: new PostCommitDispatcher(),
    unitOfWork: new TypeOrmLikeUnitOfWorkAdapter(),
    sessionStore: new RedisLikeSessionStore(),
  };
  registerUsersModule(context);
  registerAuthModule(context);
  return context;
}

function call(
  context: AppContext,
  method: string,
  path: string,
  body?: unknown,
  headers: Readonly<Record<string, string>> = {},
  cookies: Readonly<Record<string, string>> = {},
): Promise<RouteResult> {
  const handler = context.routes.match(method, path);
  if (handler === null) {
    throw new Error(`route not registered: ${method} ${path}`);
  }
  const request: HttpRequestLike = { method, url: path, body, headers, cookies };
  return (async (): Promise<RouteResult> => {
    try {
      return await handler(request);
    } catch (error) {
      const filter = new GlobalExceptionFilter(
        new LocalizationService({ defaultLocale: context.config.DEFAULT_LOCALE }),
        context.config.DEFAULT_LOCALE,
      );
      const failure = filter.handle(error, { headers: request.headers });
      return { status: failure.status, body: failure.body as unknown as JsonValue };
    }
  })();
}

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('expected object response');
  }
  return value as Record<string, unknown>;
}

function codeOf(result: RouteResult): unknown {
  return objectOf(result.body).code;
}

async function registerUser(context: AppContext): Promise<void> {
  const result = await call(context, 'POST', '/api/v1/auth/register', {
    email: 'lifecycle@example.com',
    password: 'long-lived-password',
  });
  expect(result.status).toBe(201);
}

async function mobileLogin(context: AppContext): Promise<string> {
  const login = await call(context, 'POST', '/api/v1/auth/login', {
    email: 'lifecycle@example.com',
    password: 'long-lived-password',
    clientType: 'MOBILE',
  });
  expect(login.status).toBe(200);
  return String(objectOf(objectOf(login.body).session).id);
}

describe('session lifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('enforces CSRF on web sign-out and revokes the cookie session', async () => {
    const context = createContext();
    await registerUser(context);
    const login = await call(context, 'POST', '/api/v1/auth/login', {
      email: 'lifecycle@example.com',
      password: 'long-lived-password',
      clientType: 'WEB',
    });
    const csrfToken = String(objectOf(objectOf(login.body).session).csrfToken);
    const cookie = login.headers?.['set-cookie']?.split(';')[0] ?? '';
    const web = { nova_session: cookie.split('=')[1] ?? '' };

    const me = await call(context, 'GET', '/api/v1/auth/me', undefined, {}, web);
    expect(me.status).toBe(200);

    const withoutCsrf = await call(context, 'POST', '/api/v1/auth/logout', undefined, {}, web);
    expect(withoutCsrf.status).toBe(401);
    expect(codeOf(withoutCsrf)).toBe('AUTH.SESSION_EXPIRED');

    const logout = await call(
      context,
      'POST',
      '/api/v1/auth/logout',
      undefined,
      { 'x-csrf-token': csrfToken },
      web,
    );
    expect(logout.status).toBe(204);
    const after = await call(context, 'GET', '/api/v1/auth/me', undefined, {}, web);
    expect(after.status).toBe(401);
  });

  it('rejects expired and tampered identifiers', async () => {
    const context = createContext();
    await registerUser(context);
    const sessionId = await mobileLogin(context);

    vi.advanceTimersByTime(3601_000);
    const expired = await call(context, 'GET', '/api/v1/auth/me', undefined, {
      'x-session-id': sessionId,
    });
    expect(expired.status).toBe(401);
    expect(codeOf(expired)).toBe('AUTH.SESSION_EXPIRED');
    expect(await context.sessionStore.findById(sessionId)).toBeNull();

    const tampered = await call(context, 'GET', '/api/v1/auth/me', undefined, {
      'x-session-id': 'not-a-real-session-id',
    });
    expect(tampered.status).toBe(401);
    expect(codeOf(tampered)).toBe('AUTH.SESSION_EXPIRED');
  });

  it('refreshes activity and expiry on protected requests', async () => {
    const context = createContext();
    await registerUser(context);
    const sessionId = await mobileLogin(context);
    const headers = { 'x-session-id': sessionId };

    vi.advanceTimersByTime(1800_000);
    const refreshed = await call(context, 'GET', '/api/v1/auth/me', undefined, headers);
    expect(refreshed.status).toBe(200);
    const session = await context.sessionStore.findById(sessionId);
    expect(session?.lastActivityAt).toBe('2026-01-01T00:30:00.000Z');

    vi.advanceTimersByTime(1800_000);
    const stillValid = await call(context, 'GET', '/api/v1/auth/me', undefined, headers);
    expect(stillValid.status).toBe(200);

    vi.advanceTimersByTime(3601_000);
    const expired = await call(context, 'GET', '/api/v1/auth/me', undefined, headers);
    expect(expired.status).toBe(401);
  });
});
