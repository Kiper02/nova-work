import { CSRF_HEADER_NAME } from '../../../../../packages/shared/src/constants/index.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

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
