export interface HttpRequestLike {
  readonly method: string;
  readonly url: string;
  readonly originalUrl?: string | undefined;
  readonly headers: Readonly<Record<string, string | readonly string[] | string[] | undefined>>;
  readonly cookies?: Readonly<Record<string, string | undefined>> | undefined;
  readonly body: unknown;
  readonly params?: Readonly<Record<string, string>> | undefined;
}

export function requestUrl(request: HttpRequestLike): string {
  return request.originalUrl ?? request.url;
}
