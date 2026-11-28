import { isQueryKey, keyToString, type QueryKey } from './query-key.factory.js';

export interface QueryEntry<T = unknown> {
  readonly key: QueryKey;
  readonly data: T;
  readonly updatedAt: string;
}

export type QueryDataGuard<T> = (value: unknown) => value is T;

export class QueryClient {
  private readonly entries = new Map<string, QueryEntry>();
  private readonly listeners = new Set<() => void>();
  private readonly now: () => string;

  constructor(now: () => string = () => new Date().toISOString()) {
    this.now = now;
  }

  get<T>(key: QueryKey, isValue: QueryDataGuard<T>): T | null {
    const entry = this.entries.get(keyToString(key));
    if (entry === undefined || !isValue(entry.data)) {
      return null;
    }
    return entry.data;
  }

  set<T>(key: QueryKey, data: T, isValue: QueryDataGuard<T>): void {
    if (!isValue(data)) {
      throw new Error('Query data must be mapped domain data');
    }
    this.entries.set(keyToString(key), { key, data, updatedAt: this.now() });
    this.notify();
  }

  async fetch<T>(key: QueryKey, load: () => Promise<T>, isValue: QueryDataGuard<T>): Promise<T> {
    const cached = this.get(key, isValue);
    if (cached !== null) {
      return cached;
    }
    const data = await load();
    this.set(key, data, isValue);
    return data;
  }

  invalidate(predicate: (key: QueryKey) => boolean): readonly QueryKey[] {
    const removed: QueryKey[] = [];
    for (const [serialized, entry] of this.entries) {
      if (predicate(entry.key)) {
        this.entries.delete(serialized);
        removed.push(entry.key);
      }
    }
    if (removed.length > 0) {
      this.notify();
    }
    return removed;
  }

  snapshot(): readonly QueryEntry[] {
    return [...this.entries.values()];
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of [...this.listeners]) {
      listener();
    }
  }
}

export interface QueryProvider {
  readonly client: QueryClient;
  readonly now: () => string;
}

export function createQueryProvider(
  options: { readonly client?: QueryClient } = {},
): QueryProvider {
  const client = options.client ?? new QueryClient();
  return { client, now: () => new Date().toISOString() };
}

export function useQueryClient(provider: QueryProvider): QueryClient {
  return provider.client;
}

export function isStoredQueryKey(value: unknown): value is QueryKey {
  return isQueryKey(value);
}
