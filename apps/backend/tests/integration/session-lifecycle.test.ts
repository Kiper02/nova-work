import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createTestApp,
  cookieValue,
  csrfTokenFrom,
  runtimeOf,
  type TestApp,
} from '../support/test-app.factory.js';

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('expected object response');
  }
  return value as Record<string, unknown>;
}

async function register(app: TestApp): Promise<void> {
  const response = await app.request('/api/v1/auth/register', {
    method: 'POST',
    body: { email: 'lifecycle@example.com', password: 'long-lived-password' },
  });
  expect(response.status).toBe(201);
}

async function login(app: TestApp, clientType: 'WEB' | 'MOBILE') {
  const response = await app.request('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'lifecycle@example.com', password: 'long-lived-password', clientType },
  });
  expect(response.status).toBe(200);
  return response;
}

describe('session lifecycle', () => {
  let app: TestApp;

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    app = await createTestApp({ SESSION_TTL_SECONDS: '3600' });
  });

  afterEach(async () => {
    await app.close();
    vi.useRealTimers();
  });

  it('enforces CSRF on web sign-out and revokes the cookie session', async () => {
    await register(app);
    const loginResponse = await login(app, 'WEB');
    const csrfToken = csrfTokenFrom(loginResponse.body);
    const cookie = `${app.config.SESSION_COOKIE_NAME}=${cookieValue(
      loginResponse.headers,
      app.config.SESSION_COOKIE_NAME,
    )}`;

    const me = await app.request('/api/v1/auth/me', { cookie });
    expect(me.status).toBe(200);

    const withoutCsrf = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      cookie,
    });
    expect(withoutCsrf.status).toBe(401);
    expect(objectOf(withoutCsrf.body).code).toBe('AUTH.SESSION_EXPIRED');

    const logout = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken },
      cookie,
    });
    expect(logout.status).toBe(204);
    const after = await app.request('/api/v1/auth/me', { cookie });
    expect(after.status).toBe(401);
  });

  it('rejects expired and tampered identifiers', async () => {
    await register(app);
    const loginResponse = await login(app, 'MOBILE');
    const sessionId = String(objectOf(objectOf(loginResponse.body).session).id);

    vi.advanceTimersByTime(3601_000);
    const expired = await app.request('/api/v1/auth/me', {
      headers: { 'x-session-id': sessionId },
    });
    expect(expired.status).toBe(401);
    expect(objectOf(expired.body).code).toBe('AUTH.SESSION_EXPIRED');
    expect(await runtimeOf(app.app).sessionStore!.findById(sessionId)).toBeNull();

    const tampered = await app.request('/api/v1/auth/me', {
      headers: { 'x-session-id': 'not-a-real-session-id' },
    });
    expect(tampered.status).toBe(401);
    expect(objectOf(tampered.body).code).toBe('AUTH.SESSION_EXPIRED');
  });

  it('refreshes activity and expiry on protected requests', async () => {
    await register(app);
    const loginResponse = await login(app, 'MOBILE');
    const sessionId = String(objectOf(objectOf(loginResponse.body).session).id);
    const headers = { 'x-session-id': sessionId };

    vi.advanceTimersByTime(1800_000);
    const refreshed = await app.request('/api/v1/auth/me', { headers });
    expect(refreshed.status).toBe(200);
    const session = await runtimeOf(app.app).sessionStore!.findById(sessionId);
    expect(session?.lastActivityAt).toBe('2026-01-01T00:30:00.000Z');

    vi.advanceTimersByTime(1800_000);
    const stillValid = await app.request('/api/v1/auth/me', { headers });
    expect(stillValid.status).toBe(200);

    vi.advanceTimersByTime(3601_000);
    const expired = await app.request('/api/v1/auth/me', { headers });
    expect(expired.status).toBe(401);
  });
});
