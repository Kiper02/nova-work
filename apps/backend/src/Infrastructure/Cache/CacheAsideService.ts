import type { JsonValue } from '../../Core/Domain/Shared/Enums/ErrorCode.js';
import type { CachePort } from '../../Core/Ports/CachePort.js';

export class CacheAsideService {
  private readonly cache: CachePort;
  private readonly ttlSeconds: number;

  constructor(cache: CachePort, ttlSeconds: number = 60) {
    this.cache = cache;
    if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
      throw new Error('Cache TTL must be positive');
    }
    this.ttlSeconds = ttlSeconds;
  }

  async getOrLoad<T extends JsonValue>(
    key: string,
    load: () => Promise<T>,
    isValue: (value: JsonValue) => value is T,
  ): Promise<T> {
    const cached = await this.cache.get(key);
    if (cached !== null && isValue(cached)) {
      return cached;
    }
    const value = await load();
    await this.cache.set({ key, value, ttl: this.ttlSeconds });
    return value;
  }

  async invalidate(key: string): Promise<void> {
    await this.cache.delete(key);
  }
}
