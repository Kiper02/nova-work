import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  cookieValue,
  createTestApp,
  csrfTokenFrom,
  runtimeOf,
  type TestApp,
} from '../support/test-app.factory.js';

const validCredentials = {
  email: 'User@Example.COM',
  password: 'correct-horse-battery',
};

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('expected object response');
  }
  return value as Record<string, unknown>;
}

function codeOf(response: { body: unknown }): unknown {
  return objectOf(response.body).code;
}

async function register(app: TestApp, credentials = validCredentials) {
  const response = await app.request('/api/v1/auth/register', {
    method: 'POST',
    body: credentials,
  });
  expect(response.status).toBe(201);
  return response;
}

async function login(
  app: TestApp,
  body: Record<string, unknown>,
  headers?: Record<string, string>,
) {
  const response = await app.request('/api/v1/auth/login', {
    method: 'POST',
    body,
    ...(headers === undefined ? {} : { headers }),
  });
  expect(response.status).toBe(200);
  return response;
}

describe('auth API contract', () => {
  let app: TestApp;

  beforeEach(async () => {
    app = await createTestApp({ COOKIE_SECURE: 'true' });
  });

  afterEach(async () => {
    await app.close();
  });

  it('registers without exposing a password hash and rejects duplicates publicly', async () => {
    const first = await register(app);
    expect(objectOf(first.body)).toEqual({
      id: expect.any(String),
      email: 'user@example.com',
      locale: 'EN',
    });
    expect(JSON.stringify(first.body)).not.toContain('passwordHash');

    const stored = await runtimeOf(app.app).users?.findByEmail('user@example.com');
    expect(stored?.passwordHash).toBeTypeOf('string');
    expect(stored?.passwordHash).not.toBe(validCredentials.password);

    const duplicate = await app.request('/api/v1/auth/register', {
      method: 'POST',
      body: validCredentials,
    });
    expect(duplicate.status).toBe(400);
    expect(codeOf(duplicate)).toBe('AUTH.REGISTRATION_REJECTED');
  });

  it('issues an HttpOnly web cookie without a session identifier in the body', async () => {
    await register(app);
    const loginResponse = await login(
      app,
      { ...validCredentials, clientType: 'WEB' },
      { 'user-agent': 'browser', 'accept-language': 'ru-RU' },
    );
    const session = objectOf(objectOf(loginResponse.body).session);
    expect(session.id).toBeUndefined();
    expect(session.csrfToken).toBeTypeOf('string');
    const cookie = loginResponse.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('nova_session=');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).not.toContain('passwordHash');
  });

  it('returns the session identifier only to mobile clients', async () => {
    await register(app);
    const loginResponse = await login(app, { ...validCredentials, clientType: 'MOBILE' });
    const session = objectOf(objectOf(loginResponse.body).session);
    expect(session.id).toBeTypeOf('string');
    expect(loginResponse.headers.get('set-cookie')).toBeNull();
  });

  it('serves the profile and signs out immediately', async () => {
    await register(app);
    const loginResponse = await login(app, { ...validCredentials, clientType: 'MOBILE' });
    const sessionId = String(objectOf(objectOf(loginResponse.body).session).id);
    const headers = { 'x-session-id': sessionId };

    const me = await app.request('/api/v1/auth/me', { headers });
    expect(me.status).toBe(200);
    expect(objectOf(me.body)).toEqual({
      id: expect.any(String),
      email: 'user@example.com',
      locale: 'EN',
    });

    const logout = await app.request('/api/v1/auth/logout', { method: 'POST', headers });
    expect(logout.status).toBe(204);
    const after = await app.request('/api/v1/auth/me', { headers });
    expect(after.status).toBe(401);
    expect(codeOf(after)).toBe('AUTH.SESSION_EXPIRED');
  });

  it('uses one generic credential error for unknown email and wrong password', async () => {
    await register(app);
    const unknown = await app.request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'missing@example.com', password: 'whatever-long', clientType: 'MOBILE' },
    });
    const wrong = await app.request('/api/v1/auth/login', {
      method: 'POST',
      body: { ...validCredentials, password: 'not-the-password', clientType: 'MOBILE' },
    });
    expect(unknown.status).toBe(401);
    expect(codeOf(unknown)).toBe('AUTH.INVALID_CREDENTIALS');
    expect(wrong.status).toBe(401);
    expect(codeOf(wrong)).toBe('AUTH.INVALID_CREDENTIALS');
  });

  it('accepts an HttpOnly cookie for web requests', async () => {
    await register(app);
    const loginResponse = await login(app, { ...validCredentials, clientType: 'WEB' });
    const cookie = cookieValue(loginResponse.headers, 'nova_session');
    const csrfToken = csrfTokenFrom(loginResponse.body);

    const me = await app.request('/api/v1/auth/me', {
      headers: { 'x-csrf-token': csrfToken },
      cookie: `nova_session=${cookie}`,
    });
    expect(me.status).toBe(200);
    const logout = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken },
      cookie: `nova_session=${cookie}`,
    });
    expect(logout.status).toBe(204);
  });
});
