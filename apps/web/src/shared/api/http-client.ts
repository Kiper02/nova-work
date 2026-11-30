import { SESSION_HEADER_NAME } from '@shared/constants/index';
import type {
  HttpClientRequestOptions,
  HttpMethod,
  IHttpClient,
} from '@shared/contracts/http-client.port';
import type { SessionTransportStrategy } from '@shared/contracts/session-transport.strategy';
import { ApiError, SessionExpiredEvent, isSessionExpired, mapApiError } from './api-error';
import {
  InMemoryCsrfTokenStore,
  csrfHeaders,
  rememberCsrfToken,
  type CsrfTokenStore,
} from './csrf';

export interface RequestInitLike {
  readonly method: HttpMethod;
  readonly headers: Record<string, string>;
  readonly body?: string;
  readonly credentials?: 'include' | 'omit' | 'same-origin';
}

export interface ResponseLike {
  readonly status: number;
  readonly ok: boolean;
  json(): Promise<unknown>;
}

export type FetchLike = (url: string, init: RequestInitLike) => Promise<ResponseLike>;

export type RequestInterceptor = (
  headers: Record<string, string>,
  method: HttpMethod,
  body: unknown | undefined,
) => Record<string, string>;

export type ResponseInterceptor = (payload: unknown, status: number) => unknown;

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

async function readJson(response: ResponseLike): Promise<unknown> {
  if (response.status === 204) {
    return null;
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export interface HttpClientOptions {
  readonly baseUrl: string;
  readonly transport: SessionTransportStrategy;
  readonly fetch?: FetchLike;
  readonly csrf?: CsrfTokenStore;
  readonly locale?: string;
  readonly onSessionExpired?: () => void;
}

export class HttpClient implements IHttpClient {
  private readonly csrfStore: CsrfTokenStore;
  private readonly requestInterceptors: RequestInterceptor[] = [];
  private readonly responseInterceptors: ResponseInterceptor[] = [];
  private readonly sessionExpiredEvent = new SessionExpiredEvent();

  constructor(private readonly options: HttpClientOptions) {
    this.csrfStore = options.csrf ?? new InMemoryCsrfTokenStore();
  }

  useRequestInterceptor(interceptor: RequestInterceptor): this {
    this.requestInterceptors.push(interceptor);
    return this;
  }

  useResponseInterceptor(interceptor: ResponseInterceptor): this {
    this.responseInterceptors.push(interceptor);
    return this;
  }

  get<T>(path: string, options?: HttpClientRequestOptions): Promise<T> {
    return this.request<T>('GET', path, undefined, options);
  }

  post<T>(path: string, body?: unknown, options?: HttpClientRequestOptions): Promise<T> {
    return this.request<T>('POST', path, body, options);
  }

  patch<T>(path: string, body?: unknown, options?: HttpClientRequestOptions): Promise<T> {
    return this.request<T>('PATCH', path, body, options);
  }

  delete<T>(path: string, options?: HttpClientRequestOptions): Promise<T> {
    return this.request<T>('DELETE', path, undefined, options);
  }

  get sessionExpired(): SessionExpiredEvent {
    return this.sessionExpiredEvent;
  }

  clearCsrfToken(): void {
    this.csrfStore.clear();
  }

  private async request<T>(
    method: HttpMethod,
    path: string,
    body: unknown,
    options?: HttpClientRequestOptions,
  ): Promise<T> {
    let headers: Record<string, string> = { accept: 'application/json' };
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
    }
    if (this.options.locale !== undefined) {
      headers['accept-language'] = this.options.locale;
    }
    for (const [key, value] of Object.entries(options?.headers ?? {})) {
      headers[key] = value;
    }
    if (options?.idempotencyKey !== undefined) {
      headers['idempotency-key'] = options.idempotencyKey;
    }
    for (const [key, value] of Object.entries(csrfHeaders(this.csrfStore, method))) {
      headers[key] = value;
    }
    if (this.options.transport.kind === 'HEADER') {
      const sessionId = this.options.transport.readSessionId({ headers });
      if (sessionId !== null) {
        headers[SESSION_HEADER_NAME] = sessionId;
      }
    }
    for (const interceptor of this.requestInterceptors) {
      headers = interceptor(headers, method, body);
    }

    const init: RequestInitLike = {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      ...(this.options.transport.kind === 'COOKIE' ? { credentials: 'include' as const } : {}),
    };
    const response = await resolveFetch(this.options.fetch)(`${this.options.baseUrl}${path}`, init);
    let payload: unknown = await readJson(response);
    for (const interceptor of this.responseInterceptors) {
      payload = interceptor(payload, response.status);
    }

    if (!response.ok) {
      const error: ApiError = mapApiError(payload, response.status);
      if (isSessionExpired(error)) {
        this.csrfStore.clear();
        this.sessionExpiredEvent.emit();
        this.options.onSessionExpired?.();
      }
      throw error;
    }
    rememberCsrfToken(this.csrfStore, payload);
    return payload as T;
  }
}
