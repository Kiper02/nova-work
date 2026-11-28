import { describe, expect, it } from 'vitest';
import type { AppContext } from '../../src/Modules/AppContext.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import { GlobalExceptionFilter } from '../../src/Presentation/Http/Filters/GlobalExceptionFilter.js';
import type { JsonValue } from '../../src/Core/Domain/Shared/Enums/ErrorCode.js';
import { LocalizationService } from '../../src/Presentation/Http/Filters/LocalizationService.js';
import {
  RouteRegistry,
  type HttpRequestLike,
  type RouteResult,
} from '../../src/Presentation/Http/RouteRegistry.js';
import { LoggerService } from '../../src/Infrastructure/Logging/LoggerService.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { registerAuthModule } from '../../src/Modules/AuthModule.js';
import { RedisLikeSessionStore } from '../../src/Infrastructure/Session/RedisSessionStore.js';
import { getUserRepository, registerUsersModule } from '../../src/Modules/UsersModule.js';

function createContext(): AppContext {
  const config = loadConfiguration({ COOKIE_SECURE: 'true' });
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

function makeRequest(
  method: string,
  url: string,
  body?: unknown,
  headers: Readonly<Record<string, string>> = {},
  cookies: Readonly<Record<string, string>> = {},
): HttpRequestLike {
  return { method, url, body, headers, cookies };
}

async function call(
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
  const request = makeRequest(method, path, body, headers, cookies);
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

function cookieValue(header: string | undefined): string {
  if (header === undefined) {
    throw new Error('missing set-cookie header');
  }
  return header.split(';')[0]?.split('=')[1] ?? '';
}

const validCredentials = {
  email: 'User@Example.COM',
  password: 'correct-horse-battery',
};

describe('auth API contract', () => {
  it('registers without exposing a password hash and rejects duplicates publicly', async () => {
    const context = createContext();
    const first = await call(context, 'POST', '/api/v1/auth/register', validCredentials);
    expect(first.status).toBe(201);
    expect(objectOf(first.body)).toEqual({
      id: expect.any(String),
      email: 'user@example.com',
      locale: 'EN',
    });
    expect(JSON.stringify(first.body)).not.toContain('passwordHash');

    const stored = getUserRepository(context).findByEmail('user@example.com');
    expect(stored?.passwordHash).toBeTypeOf('string');
    expect(stored?.passwordHash).not.toBe(validCredentials.password);

    const duplicate = await call(context, 'POST', '/api/v1/auth/register', validCredentials);
    expect(duplicate.status).toBe(400);
    expect(codeOf(duplicate)).toBe('AUTH.REGISTRATION_REJECTED');
  });

  it('issues an HttpOnly web cookie without a session identifier in the body', async () => {
    const context = createContext();
    await call(context, 'POST', '/api/v1/auth/register', validCredentials);
    const login = await call(
      context,
      'POST',
      '/api/v1/auth/login',
      { ...validCredentials, clientType: 'WEB' },
      { 'user-agent': 'browser', 'accept-language': 'ru-RU' },
    );
    expect(login.status).toBe(200);
    const session = objectOf(objectOf(login.body).session);
    expect(session.id).toBeUndefined();
    expect(session.csrfToken).toBeTypeOf('string');
    const cookie = login.headers?.['set-cookie'] ?? '';
    expect(cookie).toContain('nova_session=');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).not.toContain('passwordHash');
  });

  it('returns the session identifier only to mobile clients', async () => {
    const context = createContext();
    await call(context, 'POST', '/api/v1/auth/register', validCredentials);
    const login = await call(context, 'POST', '/api/v1/auth/login', {
      ...validCredentials,
      clientType: 'MOBILE',
    });
    expect(login.status).toBe(200);
    const session = objectOf(objectOf(login.body).session);
    expect(session.id).toBeTypeOf('string');
    expect(login.headers?.['set-cookie']).toBeUndefined();
  });

  it('serves the profile and signs out immediately', async () => {
    const context = createContext();
    await call(context, 'POST', '/api/v1/auth/register', validCredentials);
    const login = await call(context, 'POST', '/api/v1/auth/login', {
      ...validCredentials,
      clientType: 'MOBILE',
    });
    const sessionId = String(objectOf(objectOf(login.body).session).id);
    const headers = { 'x-session-id': sessionId };

    const me = await call(context, 'GET', '/api/v1/auth/me', undefined, headers);
    expect(me.status).toBe(200);
    expect(objectOf(me.body)).toEqual({
      id: expect.any(String),
      email: 'user@example.com',
      locale: 'EN',
    });

    const logout = await call(context, 'POST', '/api/v1/auth/logout', undefined, headers);
    expect(logout.status).toBe(204);
    const after = await call(context, 'GET', '/api/v1/auth/me', undefined, headers);
    expect(after.status).toBe(401);
    expect(codeOf(after)).toBe('AUTH.SESSION_EXPIRED');
  });

  it('uses one generic credential error for unknown email and wrong password', async () => {
    const context = createContext();
    await call(context, 'POST', '/api/v1/auth/register', validCredentials);
    const unknown = await call(context, 'POST', '/api/v1/auth/login', {
      email: 'missing@example.com',
      password: 'whatever-long',
      clientType: 'MOBILE',
    });
    const wrong = await call(context, 'POST', '/api/v1/auth/login', {
      ...validCredentials,
      password: 'not-the-password',
      clientType: 'MOBILE',
    });
    expect(unknown.status).toBe(401);
    expect(codeOf(unknown)).toBe('AUTH.INVALID_CREDENTIALS');
    expect(wrong.status).toBe(401);
    expect(codeOf(wrong)).toBe('AUTH.INVALID_CREDENTIALS');
    expect(codeOf(unknown)).toBe(codeOf(wrong));
  });

  it('accepts an HttpOnly cookie for web requests', async () => {
    const context = createContext();
    await call(context, 'POST', '/api/v1/auth/register', validCredentials);
    const login = await call(context, 'POST', '/api/v1/auth/login', {
      ...validCredentials,
      clientType: 'WEB',
    });
    const sessionCookie = cookieValue(login.headers?.['set-cookie']);
    const csrfToken = String(objectOf(objectOf(login.body).session).csrfToken);
    const me = await call(
      context,
      'GET',
      '/api/v1/auth/me',
      undefined,
      { 'x-csrf-token': csrfToken },
      { nova_session: sessionCookie },
    );
    expect(me.status).toBe(200);
    const logout = await call(
      context,
      'POST',
      '/api/v1/auth/logout',
      undefined,
      { 'x-csrf-token': csrfToken },
      { nova_session: sessionCookie },
    );
    expect(logout.status).toBe(204);
  });
});
