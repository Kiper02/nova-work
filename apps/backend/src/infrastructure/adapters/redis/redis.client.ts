import { Redis } from 'ioredis';
import type { RedisClientOptions, RedisClientPort } from './redis.client.types.js';
import { guarded, isClientLike, normalizeCount } from './redis.client.internals.js';

export type { RedisClientPort, RedisLikeClient, RedisClientOptions } from './redis.client.types.js';
export { SafeRedisClient } from './safe-redis.client.js';
export { createRedisClient, createSafeRedisClient } from './redis.client.factories.js';

export class RedisClient implements RedisClientPort {
  private readonly client: RedisClientPort;
  private readonly redis: Redis | undefined;

  constructor(source: string | RedisClientOptions | RedisClientPort = {}) {
    if (isClientLike(source)) {
      this.client = source;
      this.redis = undefined;
      return;
    }
    const options: RedisClientOptions = typeof source === 'string' ? { url: source } : source;
    const url = options.url ?? process.env.REDIS_URL ?? 'redis://localhost:6379';
    const redis = new Redis(url, { lazyConnect: true });
    this.redis = redis;
    this.client = redis;
  }

  async connect(): Promise<void> {
    await guarded('connect', async () => {
      const redis = this.redis;
      if (redis === undefined) {
        await this.client.connect();
        return;
      }
      if (redis.status === 'ready') {
        return;
      }
      if (redis.status === 'connecting' || redis.status === 'reconnecting') {
        await redis.ping();
        return;
      }
      await redis.connect();
    });
  }

  async quit(): Promise<void> {
    await guarded('quit', async () => {
      await this.client.quit();
    });
  }

  async get(key: string): Promise<string | null> {
    return guarded('get', async () => this.client.get(key));
  }

  async set(key: string, value: string): Promise<void> {
    await guarded('set', async () => {
      await this.client.set(key, value);
    });
  }

  async expire(key: string, seconds: number): Promise<number> {
    return guarded('expire', async () => normalizeCount(await this.client.expire(key, seconds)));
  }

  async del(...keys: string[]): Promise<number> {
    return guarded('del', async () => normalizeCount(await this.client.del(...keys)));
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    return guarded('sadd', async () => normalizeCount(await this.client.sadd(key, ...members)));
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    return guarded('srem', async () => normalizeCount(await this.client.srem(key, ...members)));
  }

  async smembers(key: string): Promise<string[]> {
    return guarded('smembers', async () => [...(await this.client.smembers(key))]);
  }

  async mget(...keys: string[]): Promise<Array<string | null>> {
    return guarded('mget', async () => [...(await this.client.mget(...keys))]);
  }
}

export { RedisClient as IoredisRedisClient };
