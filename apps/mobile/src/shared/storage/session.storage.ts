import * as SecureStore from 'expo-secure-store';

export interface SessionStoragePort {
  get(): string | null;
  set(sessionId: string): void;
  clear(): void;
}

export class SecureSessionStorage implements SessionStoragePort {
  private cached: string | null = null;

  constructor(private readonly key: string = 'nova.session.id') {}

  async hydrate(): Promise<string | null> {
    try {
      this.cached = await SecureStore.getItemAsync(this.key);
    } catch {
      this.cached = null;
    }
    return this.cached;
  }

  get(): string | null {
    return this.cached;
  }

  set(sessionId: string): void {
    this.cached = sessionId;
    void SecureStore.setItemAsync(this.key, sessionId).catch(() => undefined);
  }

  clear(): void {
    this.cached = null;
    void SecureStore.deleteItemAsync(this.key).catch(() => undefined);
  }
}

export const sessionStorage = new SecureSessionStorage();

export async function hydrateSessionStorage(): Promise<string | null> {
  return sessionStorage.hydrate();
}
