export interface SessionStoragePort {
  get(): string | null;
  set(sessionId: string): void;
  clear(): void;
}

export interface SecureKeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

class InMemorySecureStore implements SecureKeyValueStore {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

export class SecureSessionStorage implements SessionStoragePort {
  constructor(
    private readonly store: SecureKeyValueStore = new InMemorySecureStore(),
    private readonly key: string = 'nova.session.id',
  ) {}

  get(): string | null {
    return this.store.getItem(this.key);
  }

  set(sessionId: string): void {
    this.store.setItem(this.key, sessionId);
  }

  clear(): void {
    this.store.removeItem(this.key);
  }
}
