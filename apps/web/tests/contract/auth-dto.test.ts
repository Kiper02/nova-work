import { describe, expect, it } from 'vitest';
import { SHARED_ERROR_CODES, isApiErrorEnvelope, type ApiErrorEnvelope } from '@shared/index.js';
import { SUPPORTED_LOCALES } from '@shared/constants/index.js';
import { isAuthUser, mapAuthUserDto } from '@/entities/user/mapper';
import { ApiError } from '@/shared/api/api-error';
import { CookieTransport } from '@/shared/api/cookie-transport';
import { HttpClient } from '@/shared/api/http-client';

const envelope: ApiErrorEnvelope = {
  code: 'AUTH.SESSION_EXPIRED',
  message: 'Сессия истекла. Войдите снова.',
  correlationId: 'correlation-1',
};

describe('web shared auth DTO contract', () => {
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
      baseUrl: '/api/v1',
      transport: new CookieTransport(),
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
