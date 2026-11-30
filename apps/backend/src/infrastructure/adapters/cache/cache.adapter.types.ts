import type { CachePort } from '../../../core/ports/cache.port.js';
import type { DomainEvent } from '../../../core/domain/Shared/events/domain-event.js';
import type { EventDispatcherPort } from '../../../core/ports/event-dispatcher.port.js';
import type { RedisClientPort } from '../redis/redis.client.types.js';
import type { CacheKeyRegistry } from '../../../core/domain/Shared/services/cache-key-registry.js';

export interface RedisCacheAdapterOptions {
  readonly client: RedisClientPort;
  readonly registry?: CacheKeyRegistry | undefined;
}

export type CacheInvalidationErrorHandler = (
  error: unknown,
  key: string,
  event: DomainEvent,
) => void;

export interface CacheInvalidationSubscriberOptions {
  readonly dispatcher: EventDispatcherPort;
  readonly cache: CachePort;
  readonly registry?: CacheKeyRegistry | undefined;
  readonly onError?: CacheInvalidationErrorHandler | undefined;
}
