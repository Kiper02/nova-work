import type { JsonValue } from '../../Core/Domain/Shared/Enums/ErrorCode.js';

export interface HttpRequestLike {
  readonly method: string;
  readonly url: string;
  readonly headers: Readonly<Record<string, string | undefined>>;
  readonly cookies: Readonly<Record<string, string | undefined>>;
  readonly body: unknown;
  readonly params?: Readonly<Record<string, string>>;
}

export interface RouteResult {
  readonly status: number;
  readonly body: JsonValue;
  readonly headers?: Readonly<Record<string, string>>;
}

export type RouteHandler = (request: HttpRequestLike) => RouteResult | Promise<RouteResult>;

interface RouteEntry {
  readonly method: string;
  readonly path: string;
  readonly segments: readonly string[];
  readonly handler: RouteHandler;
}

function normalizePath(path: string): string {
  const clean = path.split('?')[0] ?? '/';
  if (clean.length === 0) {
    return '/';
  }
  return clean.startsWith('/') ? clean : `/${clean}`;
}

function splitPath(path: string): readonly string[] {
  return normalizePath(path)
    .split('/')
    .filter((segment) => segment.length > 0);
}

export class RouteRegistry {
  private readonly routes: RouteEntry[] = [];

  register(method: string, path: string, handler: RouteHandler): void {
    const normalizedMethod = method.toUpperCase();
    const normalizedPath = normalizePath(path);
    const existingIndex = this.routes.findIndex(
      (route) => route.method === normalizedMethod && route.path === normalizedPath,
    );
    const entry: RouteEntry = {
      method: normalizedMethod,
      path: normalizedPath,
      segments: splitPath(normalizedPath),
      handler,
    };
    if (existingIndex >= 0) {
      this.routes[existingIndex] = entry;
      return;
    }
    this.routes.push(entry);
  }

  match(method: string, path: string): RouteHandler | null {
    const matched = this.matchWithParams(method, path);
    if (matched === null) {
      return null;
    }
    return (request: HttpRequestLike) => matched.handler({ ...request, params: matched.params });
  }

  matchWithParams(
    method: string,
    path: string,
  ): { readonly handler: RouteHandler; readonly params: Readonly<Record<string, string>> } | null {
    const normalizedMethod = method.toUpperCase();
    const pathSegments = splitPath(path);
    for (const route of this.routes) {
      if (route.method !== normalizedMethod) {
        continue;
      }
      const params = this.matchSegments(route.segments, pathSegments);
      if (params !== null) {
        return { handler: route.handler, params };
      }
    }
    return null;
  }

  has(method: string, path: string): boolean {
    return this.match(method, path) !== null;
  }

  private matchSegments(
    routeSegments: readonly string[],
    pathSegments: readonly string[],
  ): Readonly<Record<string, string>> | null {
    if (routeSegments.length === 0 && pathSegments.length === 0) {
      return {};
    }
    const tail = routeSegments[routeSegments.length - 1];
    if (tail?.startsWith(':') && tail.endsWith('*')) {
      if (pathSegments.length < routeSegments.length - 1) {
        return null;
      }
      const params: Record<string, string> = {};
      for (let index = 0; index < routeSegments.length - 1; index += 1) {
        const routeSegment = routeSegments[index];
        const pathSegment = pathSegments[index];
        if (routeSegment === undefined || pathSegment === undefined) {
          return null;
        }
        if (routeSegment.startsWith(':')) {
          params[routeSegment.slice(1)] = decodeURIComponent(pathSegment);
          continue;
        }
        if (routeSegment !== pathSegment) {
          return null;
        }
      }
      const wildcardName = tail.slice(1, -1);
      params[wildcardName] = pathSegments
        .slice(routeSegments.length - 1)
        .map(decodeURIComponent)
        .join('/');
      return params;
    }

    if (routeSegments.length !== pathSegments.length) {
      return null;
    }
    const params: Record<string, string> = {};
    for (let index = 0; index < routeSegments.length; index += 1) {
      const routeSegment = routeSegments[index];
      const pathSegment = pathSegments[index];
      if (routeSegment === undefined || pathSegment === undefined) {
        return null;
      }
      if (routeSegment.startsWith(':')) {
        params[routeSegment.slice(1)] = decodeURIComponent(pathSegment);
        continue;
      }
      if (routeSegment !== pathSegment) {
        return null;
      }
    }
    return params;
  }
}
