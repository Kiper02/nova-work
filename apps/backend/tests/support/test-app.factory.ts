import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from '../../src/app.module.js';
import type { AppRuntimeLike } from '../../src/infrastructure/bootstrap/runtime.js';
import { loadConfiguration } from '../../src/infrastructure/config/configuration.js';
import type { AppConfig } from '../../src/infrastructure/config/environment.schema.js';
import { createSwaggerDocument } from '../../src/infrastructure/config/swagger.config.js';
import { LoggerService } from '../../src/infrastructure/adapters/logging/logger.service.js';
import { PostCommitDispatcher } from '../../src/infrastructure/adapters/database/dispatchers/post-commit-dispatcher.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/infrastructure/adapters/database/unit-of-work/type-orm-like-unit-of-work.adapter.js';
import { RedisLikeSessionStore } from '../../src/infrastructure/adapters/redis/redis-like-session-store.adapter.js';
import { RedisLikeCacheAdapter } from '../../src/infrastructure/adapters/cache/redis-like-cache.adapter.js';
import { CacheKeyRegistry } from '../../src/core/domain/Shared/services/cache-key-registry.js';
import { TypeOrmLikeUserRepository } from '../../src/infrastructure/adapters/database/repositories/user.repository.js';
import { InMemoryS3StorageAdapter } from '../../src/infrastructure/adapters/storage/in-memory-s3-storage.adapter.js';
import { createInMemoryPaymentsDependencies } from '../../src/modules/payment-dependencies.factories.js';
import type { ErrorTrackerPort } from '../../src/presentation/http/filters/all-exceptions.filter.types.js';

type ParsedBody = ReturnType<typeof JSON.parse>;

export interface TestApp {
  app: INestApplication;
  baseUrl: string;
  config: AppConfig;
  request(
    path: string,
    options?: {
      method?: string;
      body?: unknown;
      headers?: Record<string, string>;
      cookie?: string;
    },
  ): Promise<{ status: number; body: ParsedBody; text: string; headers: Headers }>;
  close(): Promise<void>;
}

const runtimes = new WeakMap<INestApplication, AppRuntimeLike>();

export function runtimeOf(app: INestApplication): AppRuntimeLike {
  const runtime = runtimes.get(app);
  if (runtime === undefined) {
    throw new Error('test application runtime is missing');
  }
  return runtime;
}

function withEnv<T>(env: Record<string, string | undefined> | undefined, load: () => T): T {
  if (env === undefined) {
    return load();
  }
  const previous = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(env)) {
    previous.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
  try {
    return load();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

function parseBody(text: string): unknown {
  if (text.length === 0) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function setCookieEntries(headers: Headers): string[] {
  const getSetCookie = (headers as Headers & { getSetCookie?(): readonly string[] }).getSetCookie;
  const raw =
    typeof getSetCookie === 'function'
      ? [...getSetCookie.call(headers)]
      : [headers.get('set-cookie') ?? ''];
  return raw
    .flatMap((value) => value.split(/,(?=\s*[^;,=]+=)/))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
}

export function cookieValue(headers: Headers, name: string): string {
  for (const entry of setCookieEntries(headers)) {
    const pair = entry.split(';')[0]?.trim() ?? '';
    const separator = pair.indexOf('=');
    if (separator <= 0 || pair.slice(0, separator).trim() !== name) {
      continue;
    }
    return decodeURIComponent(pair.slice(separator + 1).trim());
  }
  throw new Error(`missing cookie ${name}`);
}

export function setCookieHeader(headers: Headers): string {
  const pairs: string[] = [];
  for (const entry of setCookieEntries(headers)) {
    const pair = entry.split(';')[0]?.trim();
    if (pair !== undefined && pair.length > 0) {
      pairs.push(pair);
    }
  }
  if (pairs.length === 0) {
    throw new Error('missing set-cookie header');
  }
  return pairs.join('; ');
}

export function csrfTokenFrom(body: unknown): string {
  if (typeof body !== 'object' || body === null) {
    throw new Error('missing csrf token');
  }
  const session = Reflect.get(body, 'session');
  if (typeof session !== 'object' || session === null) {
    throw new Error('missing csrf token');
  }
  const token = Reflect.get(session, 'csrfToken');
  if (typeof token !== 'string' || token.length === 0) {
    throw new Error('missing csrf token');
  }
  return token;
}

export async function createTestApp(
  env: Record<string, string | undefined> = {},
): Promise<TestApp> {
  const config = withEnv(env, () => loadConfiguration());
  const logger = new LoggerService();
  const dispatcher = new PostCommitDispatcher();
  const cacheKeyRegistry = new CacheKeyRegistry();
  const tracker: ErrorTrackerPort = { capture: () => undefined };
  const runtime: AppRuntimeLike = {
    config,
    logger,
    dispatcher,
    unitOfWork: new TypeOrmLikeUnitOfWorkAdapter(dispatcher),
    sessionStore: new RedisLikeSessionStore(),
    cache: new RedisLikeCacheAdapter(cacheKeyRegistry),
    cacheKeyRegistry,
    storage: new InMemoryS3StorageAdapter({
      endpoint: `http://${config.S3_ENDPOINT}:${config.S3_PORT}`,
      publicBucket: config.S3_PUBLIC_BUCKET,
      privateBucket: config.S3_PRIVATE_BUCKET,
    }),
    users: new TypeOrmLikeUserRepository(),
    payments: createInMemoryPaymentsDependencies(logger),
    tracker,
    close: () => undefined,
  };
  const app = await NestFactory.create(AppModule.forRoot(runtime), { logger: false });
  runtimes.set(app, runtime);
  SwaggerModule.setup('docs', app, createSwaggerDocument(app), {
    swaggerOptions: { persistAuthorization: true, tagsSorter: 'alpha', operationsSorter: 'alpha' },
  });
  await app.listen(0);
  const baseUrl = (await app.getUrl()).replace(/\[::1\]/g, '127.0.0.1');

  return {
    app,
    baseUrl,
    config,
    async request(path, options = {}) {
      const headers = new Headers(options.headers ?? {});
      if (options.body !== undefined && !headers.has('content-type')) {
        headers.set('content-type', 'application/json');
      }
      if (options.cookie !== undefined) {
        headers.set('cookie', options.cookie);
      }
      const response = await fetch(`${baseUrl}${path}`, {
        method: options.method ?? 'GET',
        headers,
        ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      });
      const text = await response.text();
      return {
        status: response.status,
        body: parseBody(text),
        text,
        headers: response.headers,
      };
    },
    async close() {
      runtimes.delete(app);
      await app.close();
    },
  };
}
