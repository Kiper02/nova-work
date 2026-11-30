import { describe, expect, it } from 'vitest';
import { ApplicationError } from '../../src/core/domain/Shared/exceptions/application-error.js';
import { OAuthSignInUseCase } from '../../src/core/use-cases/auth/oauth-sign-in.use-case.js';
import type { OAuthUserRepositoryPort } from '../../src/core/use-cases/auth/oauth-sign-in.use-case.types.js';
import type { OAuthProviderPort } from '../../src/core/ports/oauth-provider.port.js';
import { InMemoryOAuthStateStore } from '../../src/infrastructure/adapters/oauth/in-memory-oauth-state-store.adapter.js';
import { InMemoryExternalIdentityRepository } from '../../src/infrastructure/adapters/database/repositories/external-identity.repository.js';
import type { SessionStorePort } from '../../src/core/ports/session-store.port.js';
import type { Session } from '../../src/core/domain/Session/entities/session.entity.js';

class InMemorySessionStore implements SessionStorePort {
  readonly sessions: Session[] = [];
  async save(session: Session): Promise<void> {
    this.sessions.push(session);
  }
  async findById(sessionId: string): Promise<Session | null> {
    return this.sessions.find((s) => s.sessionId === sessionId) ?? null;
  }
  async touch(sessionId: string, expiresAt: string): Promise<Session | null> {
    const session = await this.findById(sessionId);
    if (session === null) return null;
    const updated = session.renew(expiresAt, new Date().toISOString());
    this.sessions.splice(
      this.sessions.findIndex((s) => s.sessionId === sessionId),
      1,
      updated,
    );
    return updated;
  }
  async revoke(sessionId: string): Promise<boolean> {
    const index = this.sessions.findIndex((s) => s.sessionId === sessionId);
    if (index < 0) return false;
    this.sessions.splice(index, 1);
    return true;
  }
  async listByUserId(userId: string): Promise<readonly Session[]> {
    return this.sessions.filter((s) => s.userId === userId);
  }
}

class InMemoryUserRepo implements OAuthUserRepositoryPort {
  readonly users = new Map<string, { id: string; email: string; locale: 'EN' | 'RU' }>();
  async findById(id: string) {
    return this.users.get(id) ?? null;
  }
  async findByEmail(email: string) {
    return [...this.users.values()].find((u) => u.email === email.toLowerCase()) ?? null;
  }
  async save(user: { id: string; email: string; locale: 'EN' | 'RU' }) {
    this.users.set(user.id, { ...user, email: user.email.toLowerCase() });
  }
}

function makeProvider(provider: string): OAuthProviderPort {
  return {
    provider,
    buildAuthorizationUrl: ({ state, redirectUri }) =>
      `https://example.test/${provider}?state=${state}&redirect_uri=${encodeURIComponent(redirectUri)}`,
    async exchangeCode(code) {
      const prefix = `${provider}:`;
      if (!code.startsWith(prefix)) throw new Error('bad code');
      const profile = JSON.parse(
        Buffer.from(code.slice(prefix.length), 'base64url').toString('utf8'),
      ) as Record<string, unknown>;
      return {
        provider,
        providerAccountId: String(profile.providerAccountId),
        email: typeof profile.email === 'string' ? profile.email : undefined,
        emailVerified: profile.emailVerified === true,
        locale: profile.locale === 'RU' ? 'RU' : profile.locale === 'EN' ? 'EN' : undefined,
      };
    },
  };
}

function code(provider: string, profile: Record<string, unknown>): string {
  return `${provider}:${Buffer.from(JSON.stringify(profile), 'utf8').toString('base64url')}`;
}

describe('oauth use case', () => {
  it('links identity and creates session for new user', async () => {
    const stateStore = new InMemoryOAuthStateStore();
    const sessionStore = new InMemorySessionStore();
    const externalIdentities = new InMemoryExternalIdentityRepository();
    const users = new InMemoryUserRepo();
    const providers = new Map([['provider-a', makeProvider('provider-a')]]);
    const useCase = new OAuthSignInUseCase({
      providers,
      stateStore,
      externalIdentities,
      users,
      sessionStore,
    });
    const issued = stateStore.issue('provider-a', 'https://app/callback');
    const result = await useCase.execute({
      provider: 'provider-a',
      code: code('provider-a', {
        providerAccountId: 'acct-1',
        email: 'User@Example.com',
        emailVerified: true,
      }),
      state: issued.state,
      clientType: 'WEB',
      ip: '127.0.0.1',
      userAgent: 'agent',
      requestedLocale: 'EN',
      sessionTtlSeconds: 3600,
    });
    expect(result.user.email).toBe('user@example.com');
    expect(result.session.userId).toBe(result.user.id);
    expect(sessionStore.sessions).toHaveLength(1);
    const identity = await externalIdentities.findByProviderAccount('provider-a', 'acct-1');
    expect(identity?.userId).toBe(result.user.id);
  });

  it('rejects replayed state', async () => {
    const stateStore = new InMemoryOAuthStateStore();
    const useCase = new OAuthSignInUseCase({
      providers: new Map([['provider-a', makeProvider('provider-a')]]),
      stateStore,
      externalIdentities: new InMemoryExternalIdentityRepository(),
      users: new InMemoryUserRepo(),
      sessionStore: new InMemorySessionStore(),
    });
    const issued = stateStore.issue('provider-a', 'https://app/callback');
    const input = {
      provider: 'provider-a',
      code: code('provider-a', {
        providerAccountId: 'acct-1',
        email: 'u@example.com',
        emailVerified: true,
      }),
      state: issued.state,
      clientType: 'WEB' as const,
      ip: '127.0.0.1',
      userAgent: 'agent',
      requestedLocale: 'EN' as const,
      sessionTtlSeconds: 3600,
    };
    await useCase.execute(input);
    await expect(useCase.execute(input)).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ApplicationError && error.code === 'AUTH.OAUTH_INVALID_STATE',
    );
  });

  it('rejects unknown provider', async () => {
    const stateStore = new InMemoryOAuthStateStore();
    const issued = stateStore.issue('provider-a', 'https://app/callback');
    const useCase = new OAuthSignInUseCase({
      providers: new Map(),
      stateStore,
      externalIdentities: new InMemoryExternalIdentityRepository(),
      users: new InMemoryUserRepo(),
      sessionStore: new InMemorySessionStore(),
    });
    await expect(
      useCase.execute({
        provider: 'provider-a',
        code: 'x',
        state: issued.state,
        clientType: 'WEB',
        ip: '1',
        userAgent: 'a',
        requestedLocale: 'EN',
        sessionTtlSeconds: 3600,
      }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ApplicationError && error.code === 'AUTH.OAUTH_PROVIDER_UNAVAILABLE',
    );
  });
});
