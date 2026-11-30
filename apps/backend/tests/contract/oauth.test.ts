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

function code(provider: string, profile: Record<string, unknown>): string {
  return `${provider}:${Buffer.from(JSON.stringify(profile), 'utf8').toString('base64url')}`;
}

async function start(app: TestApp): Promise<{ state: string; authorizationUrl: string }> {
  const response = await app.request(
    '/api/v1/auth/oauth/provider-a/start?redirectUri=https://app/cb',
  );
  expect(response.status).toBe(200);
  const body = objectOf(response.body);
  return {
    state: String(body.state),
    authorizationUrl: String(body.authorizationUrl),
  };
}

function callbackPath(state: string, clientType?: 'MOBILE'): string {
  const profile = code('provider-a', {
    providerAccountId: 'a1',
    email: 'a@example.com',
    emailVerified: true,
  });
  const query = new URLSearchParams({
    code: profile,
    state,
    ...(clientType === undefined ? {} : { clientType }),
  });
  return `/api/v1/auth/oauth/provider-a/callback?${query.toString()}`;
}

describe('oauth contract', () => {
  let app: TestApp;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('starts oauth flow and returns authorization url', async () => {
    const started = await start(app);
    expect(started.authorizationUrl).toContain('state=');
    expect(started.state).toBeTypeOf('string');
  });

  it('handles callback and creates session', async () => {
    const started = await start(app);
    const response = await app.request(callbackPath(started.state, 'MOBILE'));
    expect(response.status).toBe(200);
    const body = objectOf(response.body);
    expect(objectOf(body.user).email).toBe('a@example.com');
    const session = objectOf(body.session);
    expect(session.id).toBeTypeOf('string');
  });

  it('uses the shared web session transport on oauth callback', async () => {
    const started = await start(app);
    const response = await app.request(callbackPath(started.state));
    expect(response.status).toBe(200);
    const cookie = response.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain(`Max-Age=${app.config.SESSION_TTL_SECONDS}`);
    expect(cookieValue(response.headers, app.config.SESSION_COOKIE_NAME)).toBeTypeOf('string');
    const body = objectOf(response.body);
    const session = objectOf(body.session);
    expect(session.id).toBeUndefined();
    expect(csrfTokenFrom(body)).toBeTypeOf('string');

    const me = await app.request('/api/v1/auth/me', {
      cookie: `${app.config.SESSION_COOKIE_NAME}=${cookieValue(
        response.headers,
        app.config.SESSION_COOKIE_NAME,
      )}`,
    });
    expect(me.status).toBe(200);
  });
});
