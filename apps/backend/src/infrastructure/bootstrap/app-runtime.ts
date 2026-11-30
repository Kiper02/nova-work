import { randomUUID } from 'node:crypto';
import type { CachePort } from '../../core/ports/cache.port.js';
import type { ErrorTrackerPort } from '../../presentation/http/filters/all-exceptions.filter.types.js';
import type { SessionStorePort } from '../../core/ports/session-store.port.js';
import type { IUnitOfWork } from '../../core/ports/unit-of-work.port.js';
import type { LogLevel } from '../../core/domain/Shared/events/log-event.js';
import { createLogEvent, type LogEvent } from '../../core/domain/Shared/events/log-event.js';
import type { JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import type { UserRepositoryPort } from '../../core/domain/User/repositories/user.repository.js';
import { CacheKeyRegistry } from '../../core/domain/Shared/services/cache-key-registry.js';
import { loadConfiguration } from '../config/configuration.js';
import type { AppConfig } from '../config/environment.schema.js';
import { createDataSource } from '../config/typeorm.config.js';
import { CacheInvalidationSubscriber } from '../adapters/cache/cache-invalidation.subscriber.js';
import { RedisCacheAdapter } from '../adapters/cache/redis-cache.adapter.js';
import { SentryNodeTracker } from '../adapters/sentry/sentry-node.tracker.js';
import type { SentryNodeTrackerOptions } from '../adapters/sentry/sentry.error-tracker.types.js';
import { AxiomSubscriber } from '../adapters/logging/axiom.subscriber.js';
import { ConsoleLogSubscriber } from '../adapters/logging/console.subscriber.js';
import { LoggerService } from '../adapters/logging/logger.service.js';
import { S3BatchSubscriber } from '../adapters/logging/s3-batch.subscriber.js';
import { PostCommitDispatcher } from '../adapters/database/dispatchers/post-commit-dispatcher.js';
import { SqlUserRepository } from '../adapters/database/repositories/sql-user.repository.js';
import { QueryRunnerUnitOfWork } from '../adapters/database/unit-of-work/query-runner-unit-of-work.js';
import { RedisClient } from '../adapters/redis/redis.client.js';
import type { RedisClientPort } from '../adapters/redis/redis.client.types.js';
import { RedisSessionStore } from '../adapters/redis/redis-session-store.adapter.js';
import { ensureConfiguredBuckets } from '../adapters/storage/ensure-buckets.js';
import { createS3StorageAdapterFromConfig } from '../adapters/storage/s3-storage.factories.js';
import type { S3StorageAdapter } from '../adapters/storage/s3-storage.adapter.js';
import type { DataSource } from 'typeorm';
import { createInMemoryPaymentsDependencies } from '../../modules/payment-dependencies.factories.js';
import type { InMemoryPaymentsDependencies } from '../../modules/payment.module.types.js';
import type { AppRuntimeLike } from './runtime.js';

export interface AppRuntime extends AppRuntimeLike {
  readonly config: AppConfig;
  readonly logger: LoggerService;
  readonly dispatcher: PostCommitDispatcher;
  readonly redis: RedisClientPort;
  readonly dataSource: DataSource;
  readonly users: UserRepositoryPort;
  readonly sessionStore: SessionStorePort;
  readonly cache: CachePort;
  readonly cacheKeyRegistry: CacheKeyRegistry;
  readonly storage: S3StorageAdapter;
  readonly payments: InMemoryPaymentsDependencies;
  readonly unitOfWork: IUnitOfWork;
  readonly tracker: ErrorTrackerPort;
  readonly cacheInvalidation: CacheInvalidationSubscriber;
  readonly axiom: AxiomSubscriber;
  readonly archive: S3BatchSubscriber;
  close(): Promise<void>;
}

const LOG_LEVEL_RANK: Readonly<Record<LogLevel, number>> = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function createTracker(sentry: SentryNodeTracker): ErrorTrackerPort {
  return {
    capture(details) {
      sentry.capture(
        createLogEvent({
          level: 'ERROR',
          eventType: 'http.exception',
          correlationId: details.correlationId,
          payload: {
            code: details.code,
            category: details.category,
            locale: details.locale,
            unexpected: details.unexpected,
            ...(Object.keys(details.context).length === 0
              ? {}
              : { context: details.context as unknown as JsonValue }),
          },
        }),
      );
    },
  };
}

export async function createAppRuntime(
  config: AppConfig = loadConfiguration(),
): Promise<AppRuntime> {
  const logger = new LoggerService();
  const consoleSubscriber = new ConsoleLogSubscriber();
  const minimumRank = LOG_LEVEL_RANK[config.LOG_LEVEL];
  logger.subscribe({
    name: 'console-level-filtered',
    onLog(event: LogEvent): void {
      if (LOG_LEVEL_RANK[event.level] >= minimumRank) {
        consoleSubscriber.onLog(event);
      }
    },
  });

  const redis = new RedisClient(config.REDIS_URL);
  await redis.connect();

  const dataSource = createDataSource(config);
  await dataSource.initialize();
  const users = new SqlUserRepository(dataSource);

  const storage = createS3StorageAdapterFromConfig(config);
  await ensureConfiguredBuckets(config);
  const payments = createInMemoryPaymentsDependencies(logger);

  const dispatcher = new PostCommitDispatcher((error, event) => {
    logger.error({
      eventType: 'post-commit.handler.failed',
      correlationId: randomUUID(),
      payload: {
        eventType: event.eventType,
        error: errorMessage(error),
      },
    });
  });
  const cacheKeyRegistry = new CacheKeyRegistry();
  const cache = new RedisCacheAdapter({ client: redis, registry: cacheKeyRegistry });
  const sessionStore = new RedisSessionStore(redis);
  const unitOfWork = new QueryRunnerUnitOfWork(dataSource, dispatcher);

  const cacheInvalidation = new CacheInvalidationSubscriber({
    dispatcher,
    cache,
    registry: cacheKeyRegistry,
    onError: (error, key, event) => {
      logger.warn({
        eventType: 'cache.invalidation.failed',
        correlationId: randomUUID(),
        payload: {
          eventType: event.eventType,
          ...(key.length === 0 ? {} : { key }),
          error: errorMessage(error),
        },
      });
    },
  });

  const axiom = new AxiomSubscriber({
    token: config.AXIOM_TOKEN,
    dataset: config.AXIOM_DATASET,
  });
  const archive = new S3BatchSubscriber({
    bucket: config.S3_LOG_BUCKET,
    prefix: config.S3_LOG_PREFIX,
    storage,
  });
  const sentryOptions: SentryNodeTrackerOptions = {
    dsn: config.SENTRY_DSN,
    environment: config.SENTRY_ENVIRONMENT,
    minimumLevel: 'WARN',
  };
  const sentry = new SentryNodeTracker(sentryOptions);
  logger.subscribe(axiom);
  logger.subscribe(archive);
  logger.subscribe(sentry);

  return {
    config,
    logger,
    dispatcher,
    redis,
    dataSource,
    users,
    sessionStore,
    cache,
    cacheKeyRegistry,
    storage,
    payments,
    unitOfWork,
    tracker: createTracker(sentry),
    cacheInvalidation,
    axiom,
    archive,
    async close(): Promise<void> {
      cacheInvalidation.dispose();
      await axiom.flush();
      await archive.flush();
      await redis.quit();
      if (dataSource.isInitialized) {
        await dataSource.destroy();
      }
    },
  };
}
