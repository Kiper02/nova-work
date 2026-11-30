import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, runtimeOf, type TestApp } from '../support/test-app.factory.js';
import { toPublicSessionId } from '../../src/core/domain/Session/value-objects/public-session-id.js';

interface PaginationMetaView {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface SessionEnvelope {
  data: Array<{ id: string; lastActivityAt: string }>;
  meta: PaginationMetaView;
}

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('expected object response');
  }
  return value as Record<string, unknown>;
}

function sessionEnvelopeOf(value: unknown): SessionEnvelope {
  const body = objectOf(value);
  if (!Array.isArray(body.data)) {
    throw new Error('expected paginated session response');
  }
  return body as unknown as SessionEnvelope;
}

async function registerAndLogin(app: TestApp, email: string): Promise<string[]> {
  const registered = await app.request('/api/v1/auth/register', {
    method: 'POST',
    body: { email, password: 'correct-horse-battery' },
  });
  expect(registered.status).toBe(201);
  const ids: string[] = [];
  for (const userAgent of ['agent-one', 'agent-two']) {
    const login = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'user-agent': userAgent },
      body: { email, password: 'correct-horse-battery', clientType: 'MOBILE' },
    });
    expect(login.status).toBe(200);
    ids.push(String(objectOf(objectOf(login.body).session).id));
  }
  return ids;
}

async function listSessions(app: TestApp, sessionId: string, query = ''): Promise<SessionEnvelope> {
  const response = await app.request(`/api/v1/auth/sessions${query}`, {
    headers: { 'x-session-id': sessionId },
  });
  expect(response.status).toBe(200);
  return sessionEnvelopeOf(response.body);
}

describe('sessions contract', () => {
  let app: TestApp;

  beforeEach(async () => {
    app = await createTestApp({ DEFAULT_LOCALE: 'EN' });
  });

  afterEach(async () => {
    await app.close();
  });

  it('lists sessions with public references instead of raw session ids', async () => {
    const [current, other] = await registerAndLogin(app, 'sessions@example.com');
    if (current === undefined || other === undefined) {
      throw new Error('missing session ids');
    }
    const ids = (await listSessions(app, current)).data.map((session) => session.id);
    expect(ids).toHaveLength(2);
    expect(ids).toEqual(
      expect.arrayContaining([toPublicSessionId(current), toPublicSessionId(other)]),
    );
    const response = await app.request('/api/v1/auth/sessions', {
      headers: { 'x-session-id': current },
    });
    expect(response.text).not.toContain(current);
    expect(response.text).not.toContain(other);

    const locale = await app.request('/api/v1/users/me/locale', {
      method: 'PATCH',
      headers: { 'x-session-id': current },
      body: { locale: 'RU' },
    });
    expect(locale.status).toBe(200);
  });

  it('returns the default pagination envelope for sessions', async () => {
    const [current, other] = await registerAndLogin(app, 'sessions-default@example.com');
    if (current === undefined || other === undefined) {
      throw new Error('missing session ids');
    }
    const envelope = await listSessions(app, current);
    expect(envelope.meta).toEqual({
      page: 1,
      limit: 20,
      total: 2,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    });
    expect(envelope.data).toHaveLength(2);
    expect(envelope.data.map((session) => session.id)).toEqual(
      expect.arrayContaining([toPublicSessionId(current), toPublicSessionId(other)]),
    );
  });

  it('slices sessions by page and limit', async () => {
    const [current] = await registerAndLogin(app, 'sessions-page@example.com');
    if (current === undefined) {
      throw new Error('missing session id');
    }
    const all = await listSessions(app, current);
    const first = await listSessions(app, current, '?page=1&limit=1');
    const second = await listSessions(app, current, '?page=2&limit=1');
    expect(first.meta).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
      hasNext: true,
      hasPrev: false,
    });
    expect(second.meta).toEqual({
      page: 2,
      limit: 1,
      total: 2,
      totalPages: 2,
      hasNext: false,
      hasPrev: true,
    });
    expect(second.data).toEqual([all.data[1]]);
    expect(second.data[0]?.id).not.toBe(first.data[0]?.id);
  });

  it('rejects invalid session pagination parameters', async () => {
    const [current] = await registerAndLogin(app, 'sessions-invalid@example.com');
    if (current === undefined) {
      throw new Error('missing session id');
    }
    for (const query of ['?page=0', '?page=1.5', '?limit=0', '?limit=101', '?limit=abc']) {
      const response = await app.request(`/api/v1/auth/sessions${query}`, {
        headers: { 'x-session-id': current },
      });
      expect(response.status).toBe(422);
      expect(objectOf(response.body).code).toBe('SYSTEM.VALIDATION_FAILED');
    }
  });

  it('revokes an owned session by its public reference', async () => {
    const [current, other] = await registerAndLogin(app, 'revoke@example.com');
    if (current === undefined || other === undefined) {
      throw new Error('missing session ids');
    }
    const publicSessionId = toPublicSessionId(other);
    const response = await app.request(`/api/v1/auth/sessions/${publicSessionId}`, {
      method: 'DELETE',
      headers: { 'x-session-id': current },
    });
    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    const store = runtimeOf(app.app).sessionStore!;
    expect(await store.findById(other)).toBeNull();
    expect(await store.findById(current)).not.toBeNull();
  });

  it('rejects revocation of the current session', async () => {
    const [current] = await registerAndLogin(app, 'current@example.com');
    if (current === undefined) {
      throw new Error('missing session id');
    }
    const publicSessionId = toPublicSessionId(current);
    const response = await app.request(`/api/v1/auth/sessions/${publicSessionId}`, {
      method: 'DELETE',
      headers: { 'x-session-id': current },
    });
    expect(response.status).toBe(422);
    expect(objectOf(response.body).code).toBe('SYSTEM.VALIDATION_FAILED');
    expect(await runtimeOf(app.app).sessionStore!.findById(current)).not.toBeNull();
  });
});
