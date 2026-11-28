import { SESSION_HEADER_NAME } from '../../../../../packages/shared/src/constants/index.js';
import type { SessionTransportStrategy } from '../../../../../packages/shared/src/contracts/session-transport.strategy.js';
import { ApiError, SessionExpiredEvent, isSessionExpired, mapApiError } from './api-error.js';

export interface RequestInitLike {
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body?: string;
}

export interface ResponseLike {
  readonly status: number;
  readonly ok: boolean;
  json(): Promise<unknown>;
}

export type FetchLike = (url: string, init: RequestInitLike) => Promise<ResponseLike>;

function resolveFetch(explicit: FetchLike | undefined): FetchLike {
  if (explicit !== undefined) {
    return explicit;
  }
  const candidate: unknown = Reflect.get(globalThis, 'fetch');
  if (typeof candidate === 'function') {
    return candidate as FetchLike;
  }
  throw new Error('fetch is not available in this environment');
}

export interface HttpClientOptions {
  readonly baseUrl: string;
  readonly transport: SessionTransportStrategy;
  readonly fetch?: FetchLike;
  readonly locale?: string;
  readonly onSessionExpired?: () => void;
}

export interface IHttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  patch<T>(path: string, body?: unknown): Promise<T>;
  delete<T>(path: string): Promise<T>;
}

export class HttpClient implements IHttpClient {
  readonly sessionExpired = new SessionExpiredEvent();

  constructor(private readonly options: HttpClientOptions) {}

  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', path, body);
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }

  private clearTransportSession(): void {
    const clear: unknown = Reflect.get(this.options.transport, 'clear');
    if (typeof clear === 'function') {
      (clear as () => void).call(this.options.transport);
    }
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
    }
    if (this.options.locale !== undefined) {
      headers['accept-language'] = this.options.locale;
    }
    const sessionId = this.options.transport.readSessionId({ headers });
    if (sessionId !== null) {
      headers[SESSION_HEADER_NAME] = sessionId;
    }
    const init: RequestInitLike = {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    };
    const response = await resolveFetch(this.options.fetch)(`${this.options.baseUrl}${path}`, init);
    const payload: unknown = await response.json();
    if (!response.ok) {
      const error: ApiError = mapApiError(payload, response.status);
      if (isSessionExpired(error)) {
        this.clearTransportSession();
        this.sessionExpired.emit();
        this.options.onSessionExpired?.();
      }
      throw error;
    }
    return payload as T;
  }
}
