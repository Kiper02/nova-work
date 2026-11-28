import { describe, expect, it } from 'vitest';
import { AppModule } from '../../src/app.module.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import { ApplicationError } from '../../src/Core/Domain/Shared/Exceptions/ApplicationError.js';
import {
  GlobalExceptionFilter,
  type ErrorTrackerPort,
  type ExceptionTrackerDetails,
} from '../../src/Presentation/Http/Filters/GlobalExceptionFilter.js';
import { LocaleResolverService } from '../../src/Presentation/Http/Filters/LocaleResolver.js';
import { LocalizationService } from '../../src/Presentation/Http/Filters/LocalizationService.js';
import type { DomainEvent } from '../../src/Core/Domain/Shared/Events/DomainEvent.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import { RouteRegistry } from '../../src/Presentation/Http/RouteRegistry.js';
import type { LogEvent } from '../../src/Core/Domain/Shared/Events/LogEvent.js';
import { LoggerService } from '../../src/Infrastructure/Logging/LoggerService.js';
import type { LoggerPort } from '../../src/Core/Ports/LoggerPort.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import type { AppContext } from '../../src/Modules/AppContext.js';
import { createSession } from '../../src/Core/Domain/Session/Entities/Session.js';
import { RedisLikeSessionStore } from '../../src/Infrastructure/Session/RedisSessionStore.js';
import { ChangeLocaleUseCase } from '../../src/Core/UseCases/User/ChangeLocaleUseCase.js';
import { createUser } from '../../src/Core/Domain/User/Entities/User.js';
import { TypeOrmLikeUserRepository } from '../../src/Infrastructure/Persistence/Repositories/UserRepository.js';
import {
  USERS_LOCALE_PATH,
  UsersController,
} from '../../src/Presentation/Http/Controllers/UsersController.js';

function captureLogger(events: LogEvent[]): LoggerPort {
  return {
    log: (event) => {
      events.push(event);
    },
  };
}

const RU_INVALID_CREDENTIALS = 'Неверный адрес электронной почты или пароль.';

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

  it('registers localization and error providers on the application module', () => {
    const events: LogEvent[] = [];
    const app = new AppModule({
      defaultLocale: 'RU',
      logger: captureLogger(events),
      tracker: { capture: () => undefined },
    });

    expect(
      app.providers.localization.translate('AUTH.INVALID_CREDENTIALS', undefined).message,
    ).toBe(RU_INVALID_CREDENTIALS);
    expect(
      app.providers.exceptionFilter.handle(new ApplicationError('AUTH.INVALID_CREDENTIALS'), {
        headers: {},
      }).body.message,
    ).toBe(RU_INVALID_CREDENTIALS);
    expect(events).toEqual([]);
  });
});

describe('profile locale change', () => {
  it('persists through the unit of work and dispatches a post-commit event', async () => {
    const users = new TypeOrmLikeUserRepository();
    users.save(
      createUser({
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

  it('exposes a protected profile locale endpoint', async () => {
    const users = new TypeOrmLikeUserRepository();
    users.save(
      createUser({
        id: 'user-locale-2',
        email: 'locale2@example.com',
        passwordHash: 'one-way-hash',
        locale: 'EN',
      }),
    );
    const sessionStore = new RedisLikeSessionStore();
    await sessionStore.save(
      createSession({
        sessionId: 'session-locale-2',
        userId: 'user-locale-2',
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
        locale: 'EN',
        device: {
          ip: '127.0.0.1',
          userAgent: 'test',
          clientType: 'MOBILE',
          locale: 'EN',
        },
      }),
    );
    const context: AppContext = {
      config: loadConfiguration(),
      routes: new RouteRegistry(),
      logger: new LoggerService(),
      localization: new LocalizationService(),
      dispatcher: new PostCommitDispatcher(),
      unitOfWork: new TypeOrmLikeUnitOfWorkAdapter(),
      sessionStore,
    };
    const useCase = new ChangeLocaleUseCase(users, context.unitOfWork);
    const controller = new UsersController({ context, changeLocale: useCase });

    const result = await controller.changeProfileLocale({
      method: 'PATCH',
      url: USERS_LOCALE_PATH,
      headers: { 'x-session-id': 'session-locale-2', 'x-correlation-id': 'correlation-endpoint' },
      cookies: {},
      body: { locale: 'ru' },
    });

    expect(USERS_LOCALE_PATH).toBe('/api/v1/users/me/locale');
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ id: 'user-locale-2', locale: 'RU' });
    await expect(
      controller.changeProfileLocale({
        method: 'PATCH',
        url: USERS_LOCALE_PATH,
        headers: {},
        cookies: {},
        body: { locale: 'RU' },
      }),
    ).rejects.toThrow();
    await expect(
      controller.changeProfileLocale({
        method: 'PATCH',
        url: USERS_LOCALE_PATH,
        headers: { 'x-session-id': 'session-locale-2' },
        cookies: {},
        body: { locale: 'DE' },
      }),
    ).rejects.toThrow();
  });
});
