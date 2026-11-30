import type { RedisClientPort } from './redis.client.types.js';
import { guarded, normalizeCount } from './redis.client.internals.js';

export class SafeRedisClient implements RedisClientPort {
  constructor(private readonly client: RedisClientPort) {}

  async connect(): Promise<void> {
    await guarded('connect', async () => {
      await this.client.connect();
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
