import type { RedisClientPort } from './redis.client.types.js';

export interface RedisSessionStoreOptions {
  readonly client?: RedisClientPort | undefined;
  readonly keyPrefix?: string | undefined;
  readonly userIndexPrefix?: string | undefined;
}
