import { SystemError } from '../../../core/domain/Shared/exceptions/system-error.js';
import type { RedisClientPort } from './redis.client.types.js';

export function isClientLike(value: unknown): value is RedisClientPort {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<Record<keyof RedisClientPort, unknown>>;
  return (
    typeof candidate.get === 'function' &&
    typeof candidate.set === 'function' &&
    typeof candidate.smembers === 'function'
  );
}

export async function guarded<T>(operation: string, action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error: unknown) {
    if (error instanceof SystemError) {
      throw error;
    }
    throw new SystemError('SYSTEM.UNAVAILABLE', { operation });
  }
}

export function normalizeCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}
