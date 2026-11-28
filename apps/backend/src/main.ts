import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { AppModule } from './app.module.js';
import type { AppContext } from './Modules/AppContext.js';
import { CacheModule } from './Modules/CacheModule.js';
import { loadConfiguration } from './Infrastructure/Configuration/Configuration.js';
import { ConfigModule } from './Modules/ConfigModule.js';
import { DatabaseModule } from './Modules/DatabaseModule.js';
import type { AppConfig } from './Infrastructure/Configuration/EnvironmentSchema.js';
import { ApplicationError } from './Core/Domain/Shared/Exceptions/ApplicationError.js';
import { GlobalExceptionFilter } from './Presentation/Http/Filters/GlobalExceptionFilter.js';
import { LocalizationService } from './Presentation/Http/Filters/LocalizationService.js';
import { PostCommitDispatcher } from './Infrastructure/Persistence/PostCommitDispatcher.js';
import { RouteRegistry, type RouteResult } from './Presentation/Http/RouteRegistry.js';
import { LoggerService } from './Infrastructure/Logging/LoggerService.js';
import { ConsoleLogSubscriber } from './Infrastructure/Logging/Subscribers/ConsoleLogSubscriber.js';
import { registerModules } from './Modules/ModuleRegistry.js';
import { TypeOrmLikeUnitOfWorkAdapter } from './Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { TransactionModule } from './Modules/TransactionModule.js';
import { RedisLikeSessionStore } from './Infrastructure/Session/RedisSessionStore.js';

export interface BootstrapResult {
  readonly server: Server;
  readonly app: AppModule;
  readonly config: AppConfig;
  readonly routes: RouteRegistry;
  readonly logger: LoggerService;
  close(): Promise<void>;
}

function writeResponse(
  response: ServerResponse,
  status: number,
  body: unknown,
  headers: Readonly<Record<string, string>> = {},
): void {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    ...headers,
  });
  response.end(JSON.stringify(body));
}

export function createApp(config: AppConfig = loadConfiguration()): BootstrapResult {
  const localization = new LocalizationService({ defaultLocale: config.DEFAULT_LOCALE });
  const exceptionFilter = new GlobalExceptionFilter(localization, config.DEFAULT_LOCALE);
  const logger = new LoggerService();
  logger.subscribe(new ConsoleLogSubscriber());

  const routes = new RouteRegistry();
  routes.register('GET', '/health', () => ({
    status: 200,
    body: { status: 'ok', uptimeSeconds: process.uptime() },
  }));

  const app = new AppModule();
  app.register(new ConfigModule(config));
  app.register(new DatabaseModule(config));
  app.register(new CacheModule());
  app.register(new TransactionModule());

  const dispatcher = new PostCommitDispatcher();
  const unitOfWork = new TypeOrmLikeUnitOfWorkAdapter(dispatcher);
  const sessionStore = new RedisLikeSessionStore();
  const context: AppContext = {
    config,
    routes,
    logger,
    localization,
    dispatcher,
    unitOfWork,
    sessionStore,
  };
  registerModules(context);

  const server = createServer((request: IncomingMessage, response: ServerResponse) => {
    void handle(request, response);
  });

  async function readBody(request: IncomingMessage): Promise<unknown> {
    const chunks: Buffer[] = [];
    for await (const chunk of request) {
      const value: Buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      chunks.push(value);
      if (Buffer.concat(chunks).byteLength > 1024 * 1024) {
        throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
          field: 'body',
          reason: 'too-large',
        });
      }
    }
    if (chunks.length === 0) {
      return undefined;
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'body',
        reason: 'invalid-json',
      });
    }
  }

  function parseCookies(request: IncomingMessage): Readonly<Record<string, string | undefined>> {
    const header = request.headers.cookie;
    if (header === undefined) {
      return {};
    }
    const cookies: Record<string, string | undefined> = {};
    for (const segment of header.split(';')) {
      const separator = segment.indexOf('=');
      if (separator <= 0) {
        continue;
      }
      const key = segment.slice(0, separator).trim();
      cookies[key] = decodeURIComponent(segment.slice(separator + 1).trim());
    }
    return cookies;
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const correlationId = randomUUID();
    try {
      const urlPath = (request.url ?? '/').split('?')[0] ?? '/';
      const handler = routes.match(request.method ?? 'GET', urlPath);
      if (handler === null) {
        throw new ApplicationError('SYSTEM.NOT_FOUND', { path: urlPath });
      }
      const headers: Record<string, string | undefined> = {};
      for (const [key, value] of Object.entries(request.headers)) {
        headers[key] = Array.isArray(value) ? value.join(', ') : value;
      }
      const requestLike = {
        method: request.method ?? 'GET',
        url: request.url ?? '/',
        headers,
        cookies: parseCookies(request),
        body: await readBody(request),
      };
      const result: RouteResult = await handler(requestLike);
      writeResponse(response, result.status, result.body, result.headers);
    } catch (error) {
      const failure = exceptionFilter.handle(error, {
        headers: request.headers,
        correlationId,
      });
      writeResponse(response, failure.status, failure.body);
    }
  }

  return {
    server,
    app,
    config,
    routes,
    logger,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error === undefined || error === null) {
            resolve();
          } else {
            reject(error);
          }
        });
      }),
  };
}

export function startServer(port?: number): BootstrapResult {
  const bootstrap = createApp();
  const listeningPort = port ?? bootstrap.config.APP_PORT;
  bootstrap.server.listen(listeningPort, () => {
    bootstrap.logger.emit({
      level: 'INFO',
      eventType: 'http.server.started',
      correlationId: randomUUID(),
      payload: { port: listeningPort },
    });
  });
  return bootstrap;
}

const invokedDirectly =
  process.argv[1]?.endsWith('main.ts') === true || process.argv[1]?.endsWith('main.js') === true;

if (invokedDirectly) {
  startServer();
}
