import type { JsonValue } from '../Domain/Shared/Enums/ErrorCode.js';

export interface CacheEntry {
  readonly key: string;
  readonly value: JsonValue;
  readonly ttl: number;
}

export interface CachePort {
  get(key: string): Promise<JsonValue | null>;
  set(entry: CacheEntry): Promise<void>;
  delete(key: string): Promise<boolean>;
}
