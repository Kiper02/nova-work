import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { CachePort } from '../../../core/ports/cache.port.js';
import { CacheKeyRegistry } from '../../../core/domain/Shared/services/cache-key-registry.js';
import type { DomainEvent } from '../../../core/domain/Shared/events/domain-event.js';
import type { EventDispatcherPort } from '../../../core/ports/event-dispatcher.port.js';
import type {
  CacheInvalidationErrorHandler,
  CacheInvalidationSubscriberOptions,
} from './cache.adapter.types.js';

type CacheInvalidationFirst = EventDispatcherPort | CachePort | CacheInvalidationSubscriberOptions;
type CacheInvalidationSecond = EventDispatcherPort | CachePort | CacheKeyRegistry | undefined;

function isEventDispatcher(value: unknown): value is EventDispatcherPort {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return typeof Reflect.get(value, 'subscribe') === 'function';
}

function isCachePort(value: unknown): value is CachePort {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    typeof Reflect.get(value, 'get') === 'function' &&
    typeof Reflect.get(value, 'delete') === 'function'
  );
}

function isInvalidationOptions(value: unknown): value is CacheInvalidationSubscriberOptions {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    isEventDispatcher(Reflect.get(value, 'dispatcher')) && isCachePort(Reflect.get(value, 'cache'))
  );
}

function parseInvalidationArgs(
  first: CacheInvalidationFirst,
  second: CacheInvalidationSecond,
  third: CacheKeyRegistry | CacheInvalidationErrorHandler | undefined,
  fourth: CacheInvalidationErrorHandler | undefined,
): CacheInvalidationSubscriberOptions {
  if (isInvalidationOptions(first)) {
    return first;
  }
  const registry = third instanceof CacheKeyRegistry ? third : new CacheKeyRegistry();
  const onError =
    third instanceof CacheKeyRegistry ? fourth : typeof third === 'function' ? third : undefined;
  if (isEventDispatcher(first) && isCachePort(second)) {
    return {
      dispatcher: first,
      cache: second,
      registry,
      ...(onError === undefined ? {} : { onError }),
    };
  }
  if (isCachePort(first) && isEventDispatcher(second)) {
    return {
      dispatcher: second,
      cache: first,
      registry,
      ...(onError === undefined ? {} : { onError }),
    };
  }
  throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'cacheInvalidation' });
}

export class CacheInvalidationSubscriber {
  readonly name = 'cache-invalidation';

  private readonly dispatcher: EventDispatcherPort;
  private readonly cache: CachePort;
  private readonly registry: CacheKeyRegistry;
  private readonly onError: CacheInvalidationErrorHandler;
  private readonly unsubscribe: () => void;

  constructor(
    dispatcher: EventDispatcherPort,
    cache: CachePort,
    registry?: CacheKeyRegistry,
    onError?: CacheInvalidationErrorHandler,
  );
  constructor(
    cache: CachePort,
    dispatcher: EventDispatcherPort,
    registry?: CacheKeyRegistry,
    onError?: CacheInvalidationErrorHandler,
  );
  constructor(options: CacheInvalidationSubscriberOptions);
  constructor(
    first: CacheInvalidationFirst,
    second?: CacheInvalidationSecond,
    third?: CacheKeyRegistry | CacheInvalidationErrorHandler,
    fourth?: CacheInvalidationErrorHandler,
  ) {
    const options = parseInvalidationArgs(first, second, third, fourth);
    this.dispatcher = options.dispatcher;
    this.cache = options.cache;
    this.registry = options.registry ?? new CacheKeyRegistry();
    this.onError = options.onError ?? (() => undefined);
    this.unsubscribe = this.dispatcher.subscribe((event: DomainEvent) => {
      this.onEvent(event);
    });
  }

  onEvent(event: DomainEvent): void {
    void this.invalidate(event);
  }

  async invalidate(event: DomainEvent): Promise<readonly string[]> {
    let keys: readonly string[];
    try {
      keys = this.registry.keysForEvent(event);
    } catch (error: unknown) {
      this.onError(error, '', event);
      return [];
    }
    const deleted: string[] = [];
    for (const key of keys) {
      try {
        if (await this.cache.delete(key)) {
          deleted.push(key);
        }
      } catch (error: unknown) {
        this.onError(error, key, event);
      }
    }
    return deleted;
  }

  dispose(): void {
    this.unsubscribe();
  }
}
