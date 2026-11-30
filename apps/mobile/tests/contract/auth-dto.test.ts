import type { SessionTransportStrategy } from '@shared/contracts/session-transport.strategy.js';
import { SHARED_ERROR_CODES, isApiErrorEnvelope, type ApiErrorEnvelope } from '@shared/index.js';
import { SUPPORTED_LOCALES } from '@shared/constants/index.js';
import { describe, expect, it } from 'vitest';
import { isAuthUser, mapAuthUserDto } from '../../src/entities/user/mapper.js';
import { ApiError } from '../../src/shared/api/api-error.js';
import { HttpClient } from '../../src/shared/api/http-client.js';

const envelope: ApiErrorEnvelope = {
  code: 'AUTH.SESSION_EXPIRED',
  message: 'Сессия истекла. Войдите снова.',
  correlationId: 'correlation-1',
};

const transport: SessionTransportStrategy = {
  kind: 'HEADER',
  readSessionId: () => null,
  issue: (sessionId: string) => ({ transport: 'HEADER', sessionId }),
};

describe('mobile shared auth DTO contract', () => {
  it('maps the shared user shape and keeps only public fields', () => {
    const user = mapAuthUserDto({
      id: 'user-1',
      email: 'user@example.com',
      locale: 'RU',
      passwordHash: 'must-not-appear',
    });
    expect(user).toEqual({ id: 'user-1', email: 'user@example.com', locale: 'RU' });
    expect(isAuthUser(user)).toBe(true);
    expect(SUPPORTED_LOCALES).toContain(user.locale);
    expect(JSON.stringify(user)).not.toContain('passwordHash');
  });

  it('validates the shared error envelope and reuses its server message', async () => {
    expect(isApiErrorEnvelope(envelope)).toBe(true);
    expect(SHARED_ERROR_CODES).toContain(envelope.code);
    const http = new HttpClient({
      baseUrl: 'http://localhost:3001/api/v1',
      transport,
      fetch: async () =>
        new Response(JSON.stringify(envelope), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
    });
    try {
      await http.get('/auth/me');
      throw new Error('Expected ApiError');
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        code: envelope.code,
        message: envelope.message,
        correlationId: envelope.correlationId,
        status: 401,
      });
    }
  });
});
