import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import type { CachePort } from '../../../core/ports/cache.port.js';
import type { CacheEntry } from '../../../core/ports/cache.port.types.js';
import { CacheKeyRegistry } from '../../../core/domain/Shared/services/cache-key-registry.js';

interface CacheRecord {
  readonly value: JsonValue;
  readonly expiresAtMs: number;
}

export class RedisLikeCacheAdapter implements CachePort {
  private readonly records = new Map<string, CacheRecord>();

  constructor(private readonly registry: CacheKeyRegistry = new CacheKeyRegistry()) {}

  async get(key: string): Promise<JsonValue | null> {
    this.assertKey(key);
    const record = this.records.get(key);
    if (record === undefined) {
      return null;
    }
    if (record.expiresAtMs <= Date.now()) {
      this.records.delete(key);
      return null;
    }
    return record.value;
  }

  async set(entry: CacheEntry): Promise<void> {
    this.assertKey(entry.key);
    if (!Number.isFinite(entry.ttl) || entry.ttl <= 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'ttl' });
    }
    this.records.set(entry.key, {
      value: entry.value,
      expiresAtMs: Date.now() + entry.ttl * 1000,
    });
  }

  async delete(key: string): Promise<boolean> {
    this.assertKey(key);
    return this.records.delete(key);
  }

  private assertKey(key: string): void {
    if (!this.registry.isAllowed(key)) {
      throw new ApplicationError('SYSTEM.INVALID_CACHE_KEY', { target: key });
    }
  }
}
