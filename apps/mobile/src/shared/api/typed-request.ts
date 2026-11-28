import {
  isApiErrorEnvelope,
  type ApiErrorEnvelope,
} from '../../../../../packages/shared/src/errors/api-error.js';

export type JsonLike =
  string | number | boolean | null | readonly JsonLike[] | { readonly [key: string]: JsonLike };

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface HttpClientRequest {
  readonly method: HttpMethod;
  readonly path: string;
  readonly body?: JsonLike;
  readonly headers?: Readonly<Record<string, string>>;
}

export type RequestExecutor = (url: string, init: RequestInit) => Promise<Response>;

export interface TypedHttpClientOptions {
  readonly baseUrl: string;
  readonly defaultHeaders?: () => Readonly<Record<string, string>>;
  readonly executor?: RequestExecutor;
}

export class ClientApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly correlationId: string;
  readonly context: Readonly<Record<string, string | number | boolean | null>> | undefined;

  constructor(envelope: ApiErrorEnvelope, status: number) {
    super(envelope.message);
    this.name = 'ClientApiError';
    this.code = envelope.code;
    this.status = status;
    this.correlationId = envelope.correlationId;
    this.context = envelope.context;
  }
}

export function isClientApiError(value: unknown): value is ClientApiError {
  return value instanceof ClientApiError;
}

export function toJsonLike(value: unknown): JsonLike {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(toJsonLike);
  }
  if (typeof value === 'object') {
    const result: Record<string, JsonLike> = {};
    for (const [key, child] of Object.entries(value)) {
      if (child !== undefined) {
        result[key] = toJsonLike(child);
      }
    }
    return result;
  }
  throw new Error('Value cannot be serialized as JSON');
}

export function clientErrorMessage(error: unknown): string {
  return isClientApiError(error) ? error.message : '';
}

export class TypedHttpClient {
  private readonly baseUrl: string;
  private readonly defaultHeaders: () => Readonly<Record<string, string>>;
  private readonly executor: RequestExecutor;

  constructor(options: TypedHttpClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.defaultHeaders = options.defaultHeaders ?? (() => ({}));
    this.executor = options.executor ?? ((url, init) => globalThis.fetch(url, init));
  }

  async request(request: HttpClientRequest): Promise<unknown> {
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      ...this.defaultHeaders(),
      ...request.headers,
    };
    const init: RequestInit = {
      method: request.method,
      headers,
      ...(request.body === undefined ? {} : { body: JSON.stringify(request.body) }),
    };
    const response = await this.executor(`${this.baseUrl}${request.path}`, init);
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      if (isApiErrorEnvelope(payload)) {
        throw new ClientApiError(payload, response.status);
      }
      throw new ClientApiError(
        {
          code: 'SYSTEM.UNEXPECTED',
          message: 'Request failed',
          correlationId: 'client-request',
        },
        response.status,
      );
    }
    return payload;
  }

  get(path: string, headers?: Readonly<Record<string, string>>): Promise<unknown> {
    return this.request({ method: 'GET', path, ...(headers === undefined ? {} : { headers }) });
  }

  post(path: string, body: JsonLike, headers?: Readonly<Record<string, string>>): Promise<unknown> {
    return this.request({
      method: 'POST',
      path,
      body,
      ...(headers === undefined ? {} : { headers }),
    });
  }

  delete(path: string, headers?: Readonly<Record<string, string>>): Promise<unknown> {
    return this.request({ method: 'DELETE', path, ...(headers === undefined ? {} : { headers }) });
  }
}
