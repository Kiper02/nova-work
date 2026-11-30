import { describe, expect, it } from 'vitest';
import { PostCommitDispatcher } from '../../src/infrastructure/adapters/database/dispatchers/post-commit-dispatcher.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/infrastructure/adapters/database/unit-of-work/type-orm-like-unit-of-work.adapter.js';
import { BcryptLikePasswordHasherAdapter } from '../../src/infrastructure/adapters/password/password-hasher.adapter.js';
import { RedisLikeSessionStore } from '../../src/infrastructure/adapters/redis/redis-like-session-store.adapter.js';
import { LoginUseCase } from '../../src/core/use-cases/auth/login.use-case.js';
import { LogoutUseCase } from '../../src/core/use-cases/auth/logout.use-case.js';
import { RegisterUserUseCase } from '../../src/core/use-cases/auth/register.use-case.js';
import { SessionEntityService } from '../../src/core/domain/Session/entities/session.entity.service.js';
import { TypeOrmLikeUserRepository } from '../../src/infrastructure/adapters/database/repositories/user.repository.js';

const password = 's3cure-passphrase';
const email = 'Person@Example.com';

async function expectErrorCode(promise: Promise<unknown>, code: string): Promise<void> {
  try {
    await promise;
  } catch (error) {
    expect(Reflect.get(error as object, 'code')).toBe(code);
    return;
  }
  throw new Error(`expected rejection with ${code}`);
}

function setup() {
  const users = new TypeOrmLikeUserRepository();
  const hasher = new BcryptLikePasswordHasherAdapter();
  const unitOfWork = new TypeOrmLikeUnitOfWorkAdapter(new PostCommitDispatcher());
  const sessionStore = new RedisLikeSessionStore();
  return {
    users,
    hasher,
    unitOfWork,
    sessionStore,
    register: new RegisterUserUseCase({
      users,
      hasher,
      unitOfWork,
      defaultLocale: 'EN',
    }),
    login: new LoginUseCase({
      users,
      hasher,
      sessionStore,
      unitOfWork,
      ttlSeconds: 3600,
    }),
    logout: new LogoutUseCase(sessionStore, unitOfWork),
  };
}

describe('auth use cases', () => {
  it('hashes the password and never returns it in the public profile', async () => {
    const app = setup();
    const user = await app.register.execute({ email, password });
    expect(user).toEqual({ id: expect.any(String), email: 'person@example.com', locale: 'EN' });
    expect(JSON.stringify(user)).not.toContain(password);
    const stored = app.users.findByEmail(email);
    expect(stored?.passwordHash).not.toBe(password);
    expect(await app.hasher.verify(password, stored?.passwordHash ?? '')).toBe(true);
    expect(await app.hasher.verify('another-password', stored?.passwordHash ?? '')).toBe(false);
  });

  it('maps duplicate email and invalid registration input to the public rejection code', async () => {
    const app = setup();
    await app.register.execute({ email, password });
    await expectErrorCode(
      app.register.execute({ email: 'PERSON@example.com', password }),
      'AUTH.REGISTRATION_REJECTED',
    );
    await expectErrorCode(
      app.register.execute({ email: 'not-an-email', password }),
      'AUTH.REGISTRATION_REJECTED',
    );
    expect(app.users.list()).toHaveLength(1);
  });

  it('creates a device-bound session only for valid credentials', async () => {
    const app = setup();
    await app.register.execute({ email, password });
    const result = await app.login.execute({
      input: { email, password, clientType: 'MOBILE' },
      device: { ip: '203.0.113.7', userAgent: 'mobile-app', clientType: 'MOBILE', locale: 'RU' },
    });
    expect(result.session.userId).toBe(result.user.id);
    expect(result.session.clientType).toBe('MOBILE');
    expect(result.session.locale).toBe('RU');
    expect(result.session.ip).toBe('203.0.113.7');
    expect(Date.parse(result.session.expiresAt)).toBeGreaterThan(Date.now());
    expect(await app.sessionStore.findById(result.session.sessionId)).not.toBeNull();

    await expectErrorCode(
      app.login.execute({
        input: { email, password: 'wrong-password', clientType: 'MOBILE' },
        device: { ip: '203.0.113.7', userAgent: 'mobile-app', clientType: 'MOBILE', locale: 'EN' },
      }),
      'AUTH.INVALID_CREDENTIALS',
    );
    await expectErrorCode(
      app.login.execute({
        input: { email: 'nobody@example.com', password, clientType: 'MOBILE' },
        device: { ip: '203.0.113.7', userAgent: 'mobile-app', clientType: 'MOBILE', locale: 'EN' },
      }),
      'AUTH.INVALID_CREDENTIALS',
    );
  });

  it('signs out by removing the current session', async () => {
    const app = setup();
    const session = SessionEntityService.createSession({
      sessionId: 'session-to-revoke',
      userId: 'user-id',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      locale: 'EN',
      device: { ip: '127.0.0.1', userAgent: 'test', clientType: 'MOBILE', locale: 'EN' },
    });
    await app.sessionStore.save(session);
    await app.logout.execute({ sessionId: session.sessionId });
    expect(await app.sessionStore.findById(session.sessionId)).toBeNull();
  });
});
