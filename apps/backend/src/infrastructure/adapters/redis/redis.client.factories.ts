import type { RedisClientOptions, RedisClientPort } from './redis.client.types.js';
import { isClientLike } from './redis.client.internals.js';
import { RedisClient } from './redis.client.js';
import { SafeRedisClient } from './safe-redis.client.js';

export function createRedisClient(
  source: string | RedisClientOptions | RedisClientPort = {},
): RedisClientPort {
  if (isClientLike(source)) {
    return new SafeRedisClient(source);
  }
  return new RedisClient(source);
}

export function createSafeRedisClient(client: RedisClientPort): SafeRedisClient {
  return new SafeRedisClient(client);
}
