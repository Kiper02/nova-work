import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import { isJsonValue, type JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import type { CachePort } from '../../../core/ports/cache.port.js';
import type { CacheEntry } from '../../../core/ports/cache.port.types.js';
import { CacheKeyRegistry } from '../../../core/domain/Shared/services/cache-key-registry.js';
import type { RedisClientPort } from '../redis/redis.client.types.js';
import type { RedisCacheAdapterOptions } from './cache.adapter.types.js';

function isRedisCacheClient(value: unknown): value is RedisClientPort {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<Record<keyof RedisClientPort, unknown>>;
  return (
    typeof candidate.get === 'function' &&
    typeof candidate.set === 'function' &&
    typeof candidate.del === 'function'
  );
}

function normalizeDeleteResult(value: number | boolean): boolean {
  return typeof value === 'boolean' ? value : value > 0;
}

export class RedisCacheAdapter implements CachePort {
  private readonly client: RedisClientPort;
  private readonly registry: CacheKeyRegistry;

  constructor(client: RedisClientPort, registry?: CacheKeyRegistry);
  constructor(options: RedisCacheAdapterOptions);
  constructor(
    first: RedisClientPort | RedisCacheAdapterOptions,
    registry: CacheKeyRegistry = new CacheKeyRegistry(),
  ) {
    if (isRedisCacheClient(first)) {
      this.client = first;
      this.registry = registry;
      return;
    }
    this.client = first.client;
    this.registry = first.registry ?? new CacheKeyRegistry();
  }

  async get(key: string): Promise<JsonValue | null> {
    this.assertKey(key);
    const raw = await this.client.get(key);
    if (raw === null) {
      return null;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isJsonValue(parsed)) {
        await this.client.del(key);
        return null;
      }
      return parsed;
    } catch {
      await this.client.del(key);
      return null;
    }
  }

  async set(entry: CacheEntry): Promise<void> {
    this.assertKey(entry.key);
    const ttlSeconds = Math.ceil(entry.ttl);
    if (!Number.isFinite(entry.ttl) || ttlSeconds <= 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'ttl' });
    }
    await this.client.set(entry.key, JSON.stringify(entry.value));
    await this.client.expire(entry.key, ttlSeconds);
  }

  async delete(key: string): Promise<boolean> {
    this.assertKey(key);
    const deleted = await this.client.del(key);
    return normalizeDeleteResult(deleted);
  }

  private assertKey(key: string): void {
    if (!this.registry.isAllowed(key)) {
      throw new ApplicationError('SYSTEM.INVALID_CACHE_KEY', { target: key });
    }
  }
}
