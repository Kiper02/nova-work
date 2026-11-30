import type { DataSource } from 'typeorm';
import type { CachePort } from '../../core/ports/cache.port.js';
import type { EventDispatcherPort } from '../../core/ports/event-dispatcher.port.js';
import type { LoggerPort } from '../../core/ports/logger-port.port.js';
import type { SessionStorePort } from '../../core/ports/session-store.port.js';
import type { StoragePort } from '../../core/ports/storage.port.js';
import type { IUnitOfWork } from '../../core/ports/unit-of-work.port.js';
import type { CacheKeyRegistry } from '../../core/domain/Shared/services/cache-key-registry.js';
import type { UserRepositoryPort } from '../../core/domain/User/repositories/user.repository.js';
import type { ErrorTrackerPort } from '../../presentation/http/filters/all-exceptions.filter.types.js';
import type { InMemoryPaymentsDependencies } from '../../modules/payment.module.types.js';
import type { AppConfig } from '../config/environment.schema.js';

export interface AppRuntimeLike {
  readonly config: AppConfig;
  readonly logger: LoggerPort;
  readonly dispatcher: EventDispatcherPort;
  readonly dataSource?: DataSource | undefined;
  readonly unitOfWork?: IUnitOfWork | undefined;
  readonly sessionStore?: SessionStorePort | undefined;
  readonly cache?: CachePort | undefined;
  readonly cacheKeyRegistry?: CacheKeyRegistry | undefined;
  readonly storage?: StoragePort | undefined;
  readonly users?: UserRepositoryPort | undefined;
  readonly payments?: InMemoryPaymentsDependencies | undefined;
  readonly tracker?: ErrorTrackerPort | undefined;
  close?(): void | Promise<void>;
}
