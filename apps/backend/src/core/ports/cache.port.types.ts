import type { JsonValue } from '../domain/Shared/exceptions/error-code.js';

export interface CacheEntry {
  readonly key: string;
  readonly value: JsonValue;
  readonly ttl: number;
}
