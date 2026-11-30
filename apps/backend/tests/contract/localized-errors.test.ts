import { describe, expect, it } from 'vitest';
import { ApplicationError } from '../../src/core/domain/Shared/exceptions/application-error.js';
import { GlobalExceptionFilter } from '../../src/presentation/http/filters/all-exceptions.filter.js';
import type {
  ErrorTrackerPort,
  ExceptionTrackerDetails,
} from '../../src/presentation/http/filters/all-exceptions.filter.types.js';
import { LocaleResolverService } from '../../src/presentation/http/filters/locale.resolver.js';
import { LocalizationService } from '../../src/presentation/locales/localization.service.js';
import type { DomainEvent } from '../../src/core/domain/Shared/events/domain-event.js';
import { PostCommitDispatcher } from '../../src/infrastructure/adapters/database/dispatchers/post-commit-dispatcher.js';
import type { LogEvent } from '../../src/core/domain/Shared/events/log-event.js';
import { LoggerService } from '../../src/infrastructure/adapters/logging/logger.service.js';
import type { LoggerPort } from '../../src/core/ports/logger-port.port.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/infrastructure/adapters/database/unit-of-work/type-orm-like-unit-of-work.adapter.js';
import { ChangeLocaleUseCase } from '../../src/core/use-cases/user/change-locale.use-case.js';
import { UserEntityService } from '../../src/core/domain/User/entities/user.entity.service.js';
import { TypeOrmLikeUserRepository } from '../../src/infrastructure/adapters/database/repositories/user.repository.js';
import { createTestApp } from '../support/test-app.factory.js';

const RU_INVALID_CREDENTIALS = 'Неверный адрес электронной почты или пароль.';

function captureLogger(events: LogEvent[]): LoggerPort {
  const logger = new LoggerService();
  logger.subscribe({
    name: 'test-capture',
    onLog: (event) => {
      events.push(event);
    },
  });
  return logger;
}

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('expected object response');
  }
  return value as Record<string, unknown>;
}

describe('localized error contract', () => {
  it('resolves profile, session, header and default locale in that order', () => {
    const filter = new GlobalExceptionFilter(new LocalizationService(), 'EN');
    const error = new ApplicationError('AUTH.INVALID_CREDENTIALS');
    const options = {
      headers: { 'accept-language': 'en-US' },
      user: { locale: 'RU' },
      session: { locale: 'RU' },
    };

    expect(filter.handle(error, { ...options, user: { locale: 'RU' } }).body.message).toBe(
      RU_INVALID_CREDENTIALS,
    );
    expect(
      filter.handle(error, { headers: options.headers, session: { locale: 'RU' } }).body.message,
    ).toBe(RU_INVALID_CREDENTIALS);
    expect(
      filter.handle(error, { headers: { 'accept-language': 'ru-RU;q=1,en;q=0.5' } }).body.message,
    ).toBe(RU_INVALID_CREDENTIALS);

    const defaultFilter = new GlobalExceptionFilter(new LocalizationService(), 'RU');
    expect(defaultFilter.handle(error, { headers: {} }).body.message).toBe(RU_INVALID_CREDENTIALS);
    expect(filter.handle(error, { headers: { 'accept-language': 'de-DE' } }).body.message).toBe(
      'Invalid email address or password.',
    );
  });

  it('tracks the locale source and falls back for malformed sources', () => {
    const resolver = new LocaleResolverService('EN');
    expect(
      resolver.resolve({
        profile: { locale: 'ru' },
        session: { locale: 'EN' },
        acceptLanguage: 'en',
      }),
    ).toEqual({ locale: 'RU', source: 'PROFILE' });
    expect(
      resolver.resolve({
        session: { locale: 'RU' },
        acceptLanguage: 'en',
      }),
    ).toEqual({ locale: 'RU', source: 'SESSION' });
    expect(resolver.resolve({ acceptLanguage: 'fr, de;q=0.4' })).toEqual({
      locale: 'EN',
      source: 'DEFAULT',
    });
  });

  it('emits the standard envelope with a mapped status and redacted context', () => {
    const filter = new GlobalExceptionFilter();
    const response = filter.handle(
      new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'email',
        password: 'plain-text-secret',
      }),
      { headers: {}, correlationId: 'correlation-1' },
    );

    expect(response.status).toBe(422);
    expect(response.body.code).toBe('SYSTEM.VALIDATION_FAILED');
    expect(response.body.correlationId).toBe('correlation-1');
    expect(response.body.context?.['field']).toBe('email');
    expect(response.body.context?.['password']).toBe('[REDACTED]');
  });

  it('masks unexpected errors and forwards sanitized details to logger and tracker', () => {
    const events: LogEvent[] = [];
    const tracked: ExceptionTrackerDetails[] = [];
    const tracker: ErrorTrackerPort = {
      capture: (details) => {
        tracked.push(details);
      },
    };
    const filter = new GlobalExceptionFilter({
      defaultLocale: 'EN',
      logger: captureLogger(events),
      tracker,
    });

    const response = filter.handle(new Error('password=secret sessionId=abc token=def'), {
      headers: {},
      correlationId: 'correlation-2',
      path: '/api/v1/auth/login?token=secret',
    });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      code: 'SYSTEM.UNEXPECTED',
      message: 'An unexpected error occurred. Please try again later.',
      correlationId: 'correlation-2',
    });
    expect(JSON.stringify(response.body)).not.toContain('secret');
    expect(tracked).toHaveLength(1);
    expect(tracked[0]).toMatchObject({
      code: 'SYSTEM.UNEXPECTED',
      category: 'SYSTEM',
      unexpected: true,
      correlationId: 'correlation-2',
    });
    expect(JSON.stringify(tracked[0])).not.toContain('secret');
    const failure = events.find((event) => event.eventType === 'error.unexpected');
    expect(failure?.level).toBe('ERROR');
    expect(JSON.stringify(failure?.payload)).not.toContain('secret');

    filter.handle(new ApplicationError('AUTH.INVALID_CREDENTIALS'), { headers: {} });
    expect(tracked).toHaveLength(1);
  });

  it('returns a localized error envelope from the HTTP app', async () => {
    const app = await createTestApp({ DEFAULT_LOCALE: 'RU' });
    try {
      const response = await app.request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: 'missing@example.com', password: 'short', clientType: 'MOBILE' },
        headers: { 'accept-language': 'ru-RU', 'x-correlation-id': 'corr-http-locale' },
      });
      expect(response.status).toBe(401);
      expect(objectOf(response.body)).toMatchObject({
        code: 'AUTH.INVALID_CREDENTIALS',
        message: RU_INVALID_CREDENTIALS,
        correlationId: 'corr-http-locale',
      });
    } finally {
      await app.close();
    }
  });
});

describe('profile locale change', () => {
  it('persists through the unit of work and dispatches a post-commit event', async () => {
    const users = new TypeOrmLikeUserRepository();
    users.save(
      UserEntityService.createUser({
        id: 'user-locale-1',
        email: 'User@Example.com',
        passwordHash: 'one-way-hash',
        locale: 'EN',
      }),
    );
    const dispatcher = new PostCommitDispatcher();
    const dispatched: DomainEvent[] = [];
    const unsubscribe = dispatcher.subscribe((event) => {
      dispatched.push(event);
    });
    const useCase = new ChangeLocaleUseCase(users, new TypeOrmLikeUnitOfWorkAdapter(dispatcher));

    const result = await useCase.execute({
      userId: 'user-locale-1',
      locale: 'ru',
      correlationId: 'correlation-locale',
    });

    expect(result).toMatchObject({
      userId: 'user-locale-1',
      locale: 'RU',
      correlationId: 'correlation-locale',
    });
    expect(users.findById('user-locale-1')?.locale).toBe('RU');
    expect(dispatched).toHaveLength(1);
    expect(dispatched[0]).toMatchObject({
      eventType: 'user.locale.changed',
      aggregateId: 'user-locale-1',
      correlationId: 'correlation-locale',
      payload: { locale: 'RU', previousLocale: 'EN' },
    });
    unsubscribe();

    await expect(useCase.execute({ userId: 'user-locale-1', locale: 'DE' })).rejects.toThrow();
    await expect(useCase.execute({ userId: 'missing-user', locale: 'RU' })).rejects.toThrow();
  });

  it('exposes a protected profile locale endpoint through HTTP', async () => {
    const app = await createTestApp();
    try {
      const registered = await app.request('/api/v1/auth/register', {
        method: 'POST',
        body: { email: 'locale2@example.com', password: 'correct-horse-battery' },
      });
      expect(registered.status).toBe(201);
      const login = await app.request('/api/v1/auth/login', {
        method: 'POST',
        body: {
          email: 'locale2@example.com',
          password: 'correct-horse-battery',
          clientType: 'MOBILE',
        },
      });
      expect(login.status).toBe(200);
      const sessionId = String(objectOf(objectOf(login.body).session).id);
      const path = '/api/v1/users/me/locale';

      const unauthenticated = await app.request(path, {
        method: 'PATCH',
        body: { locale: 'RU' },
      });
      expect(unauthenticated.status).toBe(401);

      const changed = await app.request(path, {
        method: 'PATCH',
        body: { locale: 'ru' },
        headers: { 'x-session-id': sessionId, 'x-correlation-id': 'correlation-endpoint' },
      });
      expect(changed.status).toBe(200);
      expect(objectOf(changed.body)).toMatchObject({ locale: 'RU' });

      const invalid = await app.request(path, {
        method: 'PATCH',
        body: { locale: 'DE' },
        headers: { 'x-session-id': sessionId },
      });
      expect(invalid.status).toBe(422);
      expect(objectOf(invalid.body).code).toBe('SYSTEM.VALIDATION_FAILED');
    } finally {
      await app.close();
    }
  });
});
