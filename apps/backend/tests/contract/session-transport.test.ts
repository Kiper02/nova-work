import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  cookieValue,
  createTestApp,
  csrfTokenFrom,
  type TestApp,
} from '../support/test-app.factory.js';

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('expected object response');
  }
  return value as Record<string, unknown>;
}

async function register(app: TestApp, email = 'transport@example.com'): Promise<void> {
  const response = await app.request('/api/v1/auth/register', {
    method: 'POST',
    body: { email, password: 'correct-horse-battery' },
  });
  expect(response.status).toBe(201);
}

async function login(app: TestApp, clientType: 'WEB' | 'MOBILE') {
  const response = await app.request('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'transport@example.com', password: 'correct-horse-battery', clientType },
  });
  expect(response.status).toBe(200);
  return response;
}

describe('session transport contract', () => {
  let app: TestApp;

  beforeEach(async () => {
    app = await createTestApp({ COOKIE_SECURE: 'true' });
  });

  afterEach(async () => {
    await app.close();
  });

  it('accepts web identifiers only from cookies and mobile identifiers from headers', async () => {
    await register(app);
    const web = await login(app, 'WEB');
    const mobile = await login(app, 'MOBILE');
    const webCookie = cookieValue(web.headers, app.config.SESSION_COOKIE_NAME);
    const mobileId = String(objectOf(objectOf(mobile.body).session).id);

    const webMe = await app.request('/api/v1/auth/me', {
      cookie: `${app.config.SESSION_COOKIE_NAME}=${webCookie}`,
    });
    expect(webMe.status).toBe(200);

    const mobileMe = await app.request('/api/v1/auth/me', {
      headers: { 'x-session-id': mobileId },
    });
    expect(mobileMe.status).toBe(200);

    const bearerMe = await app.request('/api/v1/auth/me', {
      headers: { authorization: `Bearer ${mobileId}` },
    });
    expect(bearerMe.status).toBe(200);

    const cookieWins = await app.request('/api/v1/auth/me', {
      headers: { 'x-session-id': 'not-a-real-session-id' },
      cookie: `${app.config.SESSION_COOKIE_NAME}=${webCookie}`,
    });
    expect(cookieWins.status).toBe(200);
  });

  it('enforces CSRF on web mutations and exempts mobile header requests', async () => {
    await register(app);
    const web = await login(app, 'WEB');
    const mobile = await login(app, 'MOBILE');
    const webCookie = cookieValue(web.headers, app.config.SESSION_COOKIE_NAME);
    const csrfToken = csrfTokenFrom(web.body);
    const mobileId = String(objectOf(objectOf(mobile.body).session).id);

    const withoutCsrf = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      cookie: `${app.config.SESSION_COOKIE_NAME}=${webCookie}`,
    });
    expect(withoutCsrf.status).toBe(401);
    expect(objectOf(withoutCsrf.body).code).toBe('AUTH.SESSION_EXPIRED');

    const wrongCsrf = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      headers: { 'x-csrf-token': 'wrong' },
      cookie: `${app.config.SESSION_COOKIE_NAME}=${webCookie}`,
    });
    expect(wrongCsrf.status).toBe(401);

    const validCsrf = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken },
      cookie: `${app.config.SESSION_COOKIE_NAME}=${webCookie}`,
    });
    expect(validCsrf.status).toBe(204);

    const mobileLogout = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      headers: { 'x-session-id': mobileId },
    });
    expect(mobileLogout.status).toBe(204);
  });

  it('serializes safe web cookie options and clears them on sign-out', async () => {
    await register(app);
    const loginResponse = await login(app, 'WEB');
    const cookie = loginResponse.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('nova_session=');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain(`Max-Age=${app.config.SESSION_TTL_SECONDS}`);

    const logout = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      headers: { 'x-csrf-token': csrfTokenFrom(loginResponse.body) },
      cookie: `${app.config.SESSION_COOKIE_NAME}=${cookieValue(
        loginResponse.headers,
        app.config.SESSION_COOKIE_NAME,
      )}`,
    });
    expect(logout.status).toBe(204);
    const cleared = logout.headers.get('set-cookie') ?? '';
    expect(cleared).toContain('nova_session=;');
    expect(cleared).toContain('HttpOnly');
    expect(cleared).toContain('Max-Age=0');
  });

  it('rejects missing, tampered and expired identifiers', async () => {
    const expiringApp = await createTestApp({ SESSION_TTL_SECONDS: '1' });
    try {
      const missing = await expiringApp.request('/api/v1/auth/me');
      expect(missing.status).toBe(401);
      expect(objectOf(missing.body).code).toBe('AUTH.SESSION_EXPIRED');

      const tampered = await expiringApp.request('/api/v1/auth/me', {
        headers: { 'x-session-id': 'not-a-real-session-id' },
      });
      expect(tampered.status).toBe(401);

      const registered = await expiringApp.request('/api/v1/auth/register', {
        method: 'POST',
        body: { email: 'expiring@example.com', password: 'correct-horse-battery' },
      });
      expect(registered.status).toBe(201);
      const loginResponse = await expiringApp.request('/api/v1/auth/login', {
        method: 'POST',
        body: {
          email: 'expiring@example.com',
          password: 'correct-horse-battery',
          clientType: 'MOBILE',
        },
      });
      expect(loginResponse.status).toBe(200);
      const sessionId = String(objectOf(objectOf(loginResponse.body).session).id);

      await new Promise((resolve) => setTimeout(resolve, 1_100));
      const expired = await expiringApp.request('/api/v1/auth/me', {
        headers: { 'x-session-id': sessionId },
      });
      expect(expired.status).toBe(401);
      expect(objectOf(expired.body).code).toBe('AUTH.SESSION_EXPIRED');
    } finally {
      await expiringApp.close();
    }
  });
});
