export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface HttpClientRequestOptions {
  readonly headers?: Readonly<Record<string, string>>;
  readonly idempotencyKey?: string;
}

export interface IHttpClient {
  get<T>(path: string, options?: HttpClientRequestOptions): Promise<T>;
  post<T>(path: string, body?: unknown, options?: HttpClientRequestOptions): Promise<T>;
  patch<T>(path: string, body?: unknown, options?: HttpClientRequestOptions): Promise<T>;
  delete<T>(path: string, options?: HttpClientRequestOptions): Promise<T>;
}

export interface HttpClientInterceptor<TContext> {
  before(request: HttpClientRequestOptions, context: TContext): HttpClientRequestOptions;
  after(payload: unknown, context: TContext): unknown;
}
