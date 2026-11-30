import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, runtimeOf, type TestApp } from '../support/test-app.factory.js';
import { toPublicSessionId } from '../../src/core/domain/Session/value-objects/public-session-id.js';

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('expected object response');
  }
  return value as Record<string, unknown>;
}

async function register(app: TestApp, email: string): Promise<void> {
  const response = await app.request('/api/v1/auth/register', {
    method: 'POST',
    body: { email, password: 'correct-horse-battery' },
  });
  expect(response.status).toBe(201);
}

async function login(app: TestApp, email: string, userAgent: string): Promise<string> {
  const response = await app.request('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'user-agent': userAgent },
    body: { email, password: 'correct-horse-battery', clientType: 'MOBILE' },
  });
  expect(response.status).toBe(200);
  return String(objectOf(objectOf(response.body).session).id);
}

async function publicSessions(app: TestApp, sessionId: string): Promise<string[]> {
  const response = await app.request('/api/v1/auth/sessions', {
    headers: { 'x-session-id': sessionId },
  });
  expect(response.status).toBe(200);
  const body = objectOf(response.body);
  if (!Array.isArray(body.data)) {
    throw new Error('expected paginated session response');
  }
  return (body.data as Array<{ id: string }>).map((session) => session.id);
}

describe('session revocation integration', () => {
  let app: TestApp;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('revokes owned session immediately and keeps current session valid', async () => {
    const email = 'owner@example.com';
    await register(app, email);
    const current = await login(app, email, 'agent-one');
    const owned = await login(app, email, 'agent-two');
    const currentPublicId = toPublicSessionId(current);
    const ownedPublicId = toPublicSessionId(owned);
    expect(await publicSessions(app, current)).toEqual(
      expect.arrayContaining([currentPublicId, ownedPublicId]),
    );

    const response = await app.request(`/api/v1/auth/sessions/${ownedPublicId}`, {
      method: 'DELETE',
      headers: { 'x-session-id': current },
    });
    expect(response.status).toBe(204);

    const store = runtimeOf(app.app).sessionStore!;
    expect(await store.findById(owned)).toBeNull();
    expect(await store.findById(current)).not.toBeNull();
    expect(await publicSessions(app, current)).toEqual([currentPublicId]);
  });

  it('rejects cross-user revocation', async () => {
    const currentEmail = 'current@example.com';
    const foreignEmail = 'foreign@example.com';
    await register(app, currentEmail);
    await register(app, foreignEmail);
    const current = await login(app, currentEmail, 'agent-one');
    const foreign = await login(app, foreignEmail, 'agent-two');
    const foreignPublicId = toPublicSessionId(foreign);
    expect(await publicSessions(app, foreign)).toContain(foreignPublicId);

    const response = await app.request(`/api/v1/auth/sessions/${foreignPublicId}`, {
      method: 'DELETE',
      headers: { 'x-session-id': current },
    });
    expect(response.status).toBe(403);
    const me = await app.request('/api/v1/auth/me', {
      headers: { 'x-session-id': foreign },
    });
    expect(me.status).toBe(200);
  });
});
