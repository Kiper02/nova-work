import { describe, expect, it, vi } from 'vitest';
import { S3LikeStorageAdapter } from '../../src/Infrastructure/Storage/S3StorageAdapter.js';
import { LoggerService } from '../../src/Infrastructure/Logging/LoggerService.js';
import { ConsoleLogSubscriber } from '../../src/Infrastructure/Logging/Subscribers/ConsoleLogSubscriber.js';
import { AxiomSubscriber } from '../../src/Infrastructure/Logging/Subscribers/AxiomLogSubscriber.js';
import { S3BatchSubscriber } from '../../src/Infrastructure/Logging/Subscribers/S3BatchLogSubscriber.js';
import { SentryTracker } from '../../src/Infrastructure/ErrorTracking/SentryErrorTracker.js';
import { createStoredFile } from '../../src/Core/Domain/Shared/Entities/StoredFile.js';
import { StorageService } from '../../src/Infrastructure/Storage/StorageService.js';
import { InMemoryStoredFileRepository } from '../../src/Infrastructure/Persistence/Repositories/StoredFileRepository.js';
import { StorageController } from '../../src/Presentation/Http/Controllers/StorageController.js';
import { PrivateFileGuard } from '../../src/Presentation/Http/Guards/PrivateFileGuard.js';
import { registerStorageModule } from '../../src/Modules/StorageModule.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import { RouteRegistry } from '../../src/Presentation/Http/RouteRegistry.js';
import { LocalizationService } from '../../src/Presentation/Http/Filters/LocalizationService.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { RedisLikeSessionStore } from '../../src/Infrastructure/Session/RedisSessionStore.js';
import type { AppContext } from '../../src/Modules/AppContext.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';

const session = {
  sessionId: 'session-1',
  userId: 'user-1',
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  createdAt: new Date().toISOString(),
  lastActivityAt: new Date().toISOString(),
  ip: '127.0.0.1',
  userAgent: 'vitest',
  clientType: 'WEB' as const,
  locale: 'EN' as const,
};

function makeContext(): AppContext {
  const config = loadConfiguration({});
  return {
    config,
    routes: new RouteRegistry(),
    logger: new LoggerService(),
    localization: new LocalizationService({ defaultLocale: 'EN' }),
    dispatcher: new PostCommitDispatcher(),
    unitOfWork: new TypeOrmLikeUnitOfWorkAdapter(),
    sessionStore: new RedisLikeSessionStore(),
  };
}

describe('logging and storage integration', () => {
  it('delivers events to console, axiom batch, and s3 archive with redaction', async () => {
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const axiomDelivered: unknown[] = [];
    const archived: unknown[] = [];
    const logger = new LoggerService();
    logger.subscribe(new ConsoleLogSubscriber());
    const axiom = new AxiomSubscriber({
      token: 'token',
      dataset: 'dataset',
      batchSize: 10,
      deliver: (events) => {
        axiomDelivered.push(...events);
      },
    });
    logger.subscribe(axiom);
    const s3 = new S3BatchSubscriber({
      bucket: 'logs',
      prefix: 'app',
      batchSize: 10,
      archive: (_bucket, _key, events) => {
        archived.push(...events);
      },
    });
    logger.subscribe(s3);

    logger.emit({
      level: 'INFO',
      eventType: 'integration.log',
      correlationId: 'corr-int-log',
      payload: { password: 'secret', token: 'tok', sessionId: 'sid', ok: true },
    });
    await axiom.flush();
    await s3.flush();

    expect(write).toHaveBeenCalled();
    expect(axiomDelivered).toHaveLength(1);
    expect(archived).toHaveLength(1);
    const axiomEvent = axiomDelivered[0] as {
      correlationId: string;
      payload: Record<string, unknown>;
    };
    expect(axiomEvent.correlationId).toBe('corr-int-log');
    expect(axiomEvent.payload.password).toBe('[REDACTED]');
    expect(axiomEvent.payload.token).toBe('[REDACTED]');
    expect(axiomEvent.payload.sessionId).toBe('[REDACTED]');
    write.mockRestore();
  });

  it('forwards critical errors to tracker without sensitive data', () => {
    const forwarded: unknown[] = [];
    const tracker = new SentryTracker({
      dsn: 'https://example.invalid/1',
      environment: 'test',
      forward: (event) => {
        forwarded.push(event);
      },
    });
    const logger = new LoggerService();
    logger.subscribe({
      name: 'tracker-forwarder',
      onLog: (event) => {
        if (event.level === 'ERROR') {
          tracker.capture(event);
        }
      },
    });

    logger.emit({
      level: 'ERROR',
      eventType: 'system.unhandled',
      correlationId: 'corr-tracker',
      payload: { password: 'secret', token: 'tok', sessionId: 'sid', message: 'boom' },
    });

    expect(forwarded).toHaveLength(1);
    const sent = forwarded[0] as { correlationId: string; payload: Record<string, unknown> };
    expect(sent.correlationId).toBe('corr-tracker');
    expect(sent.payload.password).toBe('[REDACTED]');
    expect(sent.payload.token).toBe('[REDACTED]');
    expect(sent.payload.sessionId).toBe('[REDACTED]');
  });

  it('stores and retrieves public and private files through storage service and routes', async () => {
    const context = makeContext();
    await context.sessionStore.save(session);
    const adapter = new S3LikeStorageAdapter({
      endpoint: 'http://localhost:9000',
      publicBucket: 'public-bucket',
      privateBucket: 'private-bucket',
    });
    const repository = new InMemoryStoredFileRepository();
    const service = new StorageService(adapter, repository);
    const controller = new StorageController(context, service, new PrivateFileGuard(context));

    registerStorageModule(context, { storage: adapter, repository, controller });

    const uploadPublic = context.routes.match('POST', '/api/v1/storage/files');
    const getMatch = context.routes.matchWithParams(
      'GET',
      '/api/v1/storage/files/public/readme.txt',
    );
    expect(uploadPublic).not.toBeNull();
    expect(getMatch).not.toBeNull();

    const publicResponse = await uploadPublic?.({
      method: 'POST',
      url: '/api/v1/storage/files',
      headers: { 'x-session-id': session.sessionId },
      cookies: {},
      body: {
        ownerId: 'user-1',
        objectKey: 'public/readme.txt',
        contentType: 'text/plain',
        visibility: 'PUBLIC',
        contentBase64: Buffer.from('hello public').toString('base64'),
      },
    });
    expect(publicResponse?.status).toBe(201);

    const privateResponse = await uploadPublic?.({
      method: 'POST',
      url: '/api/v1/storage/files',
      headers: { 'x-session-id': session.sessionId },
      cookies: {},
      body: {
        ownerId: 'user-1',
        objectKey: 'private/secret.txt',
        contentType: 'text/plain',
        visibility: 'PRIVATE',
        contentBase64: Buffer.from('hello private').toString('base64'),
      },
    });
    expect(privateResponse?.status).toBe(201);

    const publicGet = await getMatch?.handler({
      method: 'GET',
      url: '/api/v1/storage/files/public/readme.txt',
      headers: {},
      cookies: {},
      body: undefined,
      params: getMatch.params,
    });
    expect(publicGet?.status).toBe(200);

    const privateMatch = context.routes.matchWithParams(
      'GET',
      '/api/v1/storage/files/private/secret.txt',
    );
    expect(privateMatch).not.toBeNull();

    await expect(
      privateMatch?.handler({
        method: 'GET',
        url: '/api/v1/storage/files/private/secret.txt',
        headers: {},
        cookies: {},
        body: undefined,
        params: privateMatch.params,
      }),
    ).rejects.toMatchObject({ code: 'AUTH.SESSION_EXPIRED' });

    const privateAllowed = await privateMatch?.handler({
      method: 'GET',
      url: '/api/v1/storage/files/private/secret.txt',
      headers: { 'x-session-id': session.sessionId },
      cookies: {},
      body: undefined,
      params: privateMatch.params,
    });
    expect(privateAllowed?.status).toBe(200);
    expect(privateAllowed?.body).toMatchObject({ objectKey: 'private/secret.txt' });

    const stored = createStoredFile({
      id: 'file-id',
      ownerId: 'user-1',
      objectKey: 'public/direct.txt',
      contentType: 'text/plain',
      sizeBytes: 4,
      visibility: 'PUBLIC',
      createdAt: new Date().toISOString(),
    });
    await adapter.put(stored, new Uint8Array([1, 2, 3, 4]));
    expect(await adapter.get(stored.objectKey)).toEqual(new Uint8Array([1, 2, 3, 4]));
  });
});
