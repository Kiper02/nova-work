import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/main.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import {
  GlobalExceptionFilter,
  type ExceptionResponse,
} from '../../src/Presentation/Http/Filters/GlobalExceptionFilter.js';
import type {
  HttpRequestLike,
  RouteHandler,
  RouteResult,
} from '../../src/Presentation/Http/RouteRegistry.js';
import { registerOAuthModule } from '../../src/Modules/OAuthModule.js';
import { InMemoryOAuthStateStore } from '../../src/Infrastructure/Gateways/OAuth/OAuthStateStore.js';
import { InMemoryExternalIdentityRepository } from '../../src/Infrastructure/Persistence/Repositories/ExternalIdentityRepository.js';
import type { OAuthProviderPort } from '../../src/Core/Ports/OAuthProviderPort.js';
import type { OAuthUserRepositoryPort } from '../../src/Core/UseCases/Auth/OAuthSignInUseCase.js';
import { LocalizationService } from '../../src/Presentation/Http/Filters/LocalizationService.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { RedisLikeSessionStore } from '../../src/Infrastructure/Session/RedisSessionStore.js';

const filter = new GlobalExceptionFilter();
async function call(
  handler: RouteHandler | null,
  req: HttpRequestLike,
): Promise<RouteResult | ExceptionResponse> {
  if (handler === null) throw new Error('handler missing');
  try {
    return await handler(req);
  } catch (error) {
    const f = filter.handle(error, { headers: req.headers ?? {} });
    return { status: f.status, body: f.body };
  }
}

class UserRepo implements OAuthUserRepositoryPort {
  private readonly byId = new Map<string, { id: string; email: string; locale: 'EN' | 'RU' }>();
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findByEmail(email: string) {
    return [...this.byId.values()].find((u) => u.email === email.toLowerCase()) ?? null;
  }
  async save(user: { id: string; email: string; locale: 'EN' | 'RU' }) {
    this.byId.set(user.id, { ...user, email: user.email.toLowerCase() });
  }
}

function provider(name: string): OAuthProviderPort {
  return {
    provider: name,
    buildAuthorizationUrl: ({ state, redirectUri }) =>
      `https://auth.example/${name}?state=${state}&redirect_uri=${encodeURIComponent(redirectUri)}`,
    async exchangeCode(code) {
      const profile = JSON.parse(
        Buffer.from(code.slice(name.length + 1), 'base64url').toString('utf8'),
      ) as Record<string, unknown>;
      return {
        provider: name,
        providerAccountId: String(profile.providerAccountId),
        email: typeof profile.email === 'string' ? profile.email : undefined,
        emailVerified: profile.emailVerified === true,
        locale: profile.locale === 'RU' ? 'RU' : 'EN',
      };
    },
  };
}

function code(name: string, profile: Record<string, unknown>): string {
  return `${name}:${Buffer.from(JSON.stringify(profile), 'utf8').toString('base64url')}`;
}

describe('oauth contract', () => {
  it('starts oauth flow and returns authorization url', async () => {
    const config = loadConfiguration({});
    const app = createApp(config);
    const localization = new LocalizationService({ defaultLocale: config.DEFAULT_LOCALE });
    const dispatcher = new PostCommitDispatcher();
    const unitOfWork = new TypeOrmLikeUnitOfWorkAdapter(dispatcher);
    const sessionStore = new RedisLikeSessionStore();
    const stateStore = new InMemoryOAuthStateStore();
    registerOAuthModule(
      {
        config,
        routes: app.routes,
        logger: app.logger,
        localization,
        dispatcher,
        unitOfWork,
        sessionStore,
      } as unknown as Parameters<typeof registerOAuthModule>[0],
      {
        providers: new Map([['provider-a', provider('provider-a')]]),
        stateStore,
        externalIdentities: new InMemoryExternalIdentityRepository(),
        users: new UserRepo(),
      },
    );
    const handler = app.routes.match('GET', '/api/v1/auth/oauth/provider-a/start');
    const result = await call(handler, {
      method: 'GET',
      url: '/api/v1/auth/oauth/provider-a/start?redirectUri=https://app/cb',
      headers: {},
      cookies: {},
      body: undefined,
    });
    expect(result.status).toBe(200);
    expect((result.body as { authorizationUrl: string }).authorizationUrl).toContain('state=');
  });

  it('handles callback and creates session', async () => {
    const config = loadConfiguration({});
    const app = createApp(config);
    const localization = new LocalizationService({ defaultLocale: config.DEFAULT_LOCALE });
    const dispatcher = new PostCommitDispatcher();
    const unitOfWork = new TypeOrmLikeUnitOfWorkAdapter(dispatcher);
    const sessionStore = new RedisLikeSessionStore();
    const stateStore = new InMemoryOAuthStateStore();
    registerOAuthModule(
      {
        config,
        routes: app.routes,
        logger: app.logger,
        localization,
        dispatcher,
        unitOfWork,
        sessionStore,
      } as unknown as Parameters<typeof registerOAuthModule>[0],
      {
        providers: new Map([['provider-a', provider('provider-a')]]),
        stateStore,
        externalIdentities: new InMemoryExternalIdentityRepository(),
        users: new UserRepo(),
      },
    );
    const start = app.routes.match('GET', '/api/v1/auth/oauth/provider-a/start');
    const startResult = await call(start, {
      method: 'GET',
      url: '/api/v1/auth/oauth/provider-a/start?redirectUri=https://app/cb',
      headers: {},
      cookies: {},
      body: undefined,
    });
    const state = (startResult.body as { state: string }).state;
    const callback = app.routes.match('GET', '/api/v1/auth/oauth/provider-a/callback');
    const result = await call(callback, {
      method: 'GET',
      url: `/api/v1/auth/oauth/provider-a/callback?code=${encodeURIComponent(code('provider-a', { providerAccountId: 'a1', email: 'a@example.com', emailVerified: true }))}&state=${encodeURIComponent(state)}`,
      headers: { 'x-client-type': 'MOBILE' },
      cookies: {},
      body: undefined,
    });
    expect(result.status).toBe(200);
    const body = result.body as { session: { id?: string }; user: { email: string } };
    expect(body.user.email).toBe('a@example.com');
    expect(body.session.id).toBeTypeOf('string');
  });
});
