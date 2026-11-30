import type { JsonValue } from '../domain/Shared/exceptions/error-code.js';
import type { CacheEntry } from './cache.port.types.js';

export abstract class CachePort {
  abstract get(key: string): Promise<JsonValue | null>;
  abstract set(entry: CacheEntry): Promise<void>;
  abstract delete(key: string): Promise<boolean>;
}
