import { CSRF_HEADER_NAME } from '../../../../../packages/shared/src/constants/index';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const CSRF_STORAGE_KEY = 'nova-work.csrf-token';

export interface CsrfTokenStore {
  get(): string | null;
  set(token: string): void;
  clear(): void;
}

export class InMemoryCsrfTokenStore implements CsrfTokenStore {
  private token: string | null = null;

  get(): string | null {
    return this.token;
  }

  set(token: string): void {
    this.token = token;
  }

  clear(): void {
    this.token = null;
  }
}

export class SessionCsrfTokenStore implements CsrfTokenStore {
  private readonly fallback = new InMemoryCsrfTokenStore();

  get(): string | null {
    const storage = this.storage();
    if (storage !== null) {
      try {
        const token = storage.getItem(CSRF_STORAGE_KEY);
        if (token !== null) {
          return token;
        }
      } catch {
        return this.fallback.get();
      }
    }
    return this.fallback.get();
  }

  set(token: string): void {
    this.fallback.set(token);
    const storage = this.storage();
    if (storage !== null) {
      try {
        storage.setItem(CSRF_STORAGE_KEY, token);
      } catch {
        return;
      }
    }
  }

  clear(): void {
    this.fallback.clear();
    const storage = this.storage();
    if (storage !== null) {
      try {
        storage.removeItem(CSRF_STORAGE_KEY);
      } catch {
        return;
      }
    }
  }

  private storage(): Storage | null {
    if (typeof window === 'undefined') {
      return null;
    }
    try {
      return window.sessionStorage;
    } catch {
      return null;
    }
  }
}

export function rememberCsrfToken(store: CsrfTokenStore, payload: unknown): void {
  if (typeof payload !== 'object' || payload === null) {
    return;
  }
  const session = Reflect.get(payload, 'session');
  if (typeof session !== 'object' || session === null) {
    return;
  }
  const token = Reflect.get(session, 'csrfToken');
  if (typeof token === 'string' && token.length > 0) {
    store.set(token);
  }
}

export function csrfHeaders(
  store: CsrfTokenStore,
  method: string,
): Readonly<Record<string, string>> {
  if (!MUTATING_METHODS.has(method.toUpperCase())) {
    return {};
  }
  const token = store.get();
  return token === null ? {} : { [CSRF_HEADER_NAME]: token };
}
