import { describe, expect, it, vi } from 'vitest';
import { InMemoryS3StorageAdapter } from '../../src/infrastructure/adapters/storage/in-memory-s3-storage.adapter.js';
import { LoggerService } from '../../src/infrastructure/adapters/logging/logger.service.js';
import { ConsoleLogSubscriber } from '../../src/infrastructure/adapters/logging/console.subscriber.js';
import { AxiomSubscriber } from '../../src/infrastructure/adapters/logging/axiom.subscriber.js';
import { S3BatchSubscriber } from '../../src/infrastructure/adapters/logging/s3-batch.subscriber.js';
import { SentryTracker } from '../../src/infrastructure/adapters/sentry/sentry.tracker.js';
import { StoredFileEntityService } from '../../src/core/domain/Storage/entities/stored-file.entity.service.js';
import { StorageService } from '../../src/infrastructure/adapters/storage/storage.service.js';
import { InMemoryStoredFileRepository } from '../../src/infrastructure/adapters/database/repositories/stored-file.repository.js';
import { createTestApp } from '../support/test-app.factory.js';

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('expected object response');
  }
  return value as Record<string, unknown>;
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

  it('stores and retrieves public and private files through the HTTP app', async () => {
    const app = await createTestApp();
    try {
      const registered = await app.request('/api/v1/auth/register', {
        method: 'POST',
        body: { email: 'storage@example.com', password: 'correct-horse-battery' },
      });
      expect(registered.status).toBe(201);
      const login = await app.request('/api/v1/auth/login', {
        method: 'POST',
        body: {
          email: 'storage@example.com',
          password: 'correct-horse-battery',
          clientType: 'MOBILE',
        },
      });
      expect(login.status).toBe(200);
      const sessionId = String(objectOf(objectOf(login.body).session).id);
      const me = await app.request('/api/v1/auth/me', {
        headers: { 'x-session-id': sessionId },
      });
      expect(me.status).toBe(200);
      const ownerId = String(objectOf(me.body).id);

      const publicUpload = await app.request('/api/v1/storage/files', {
        method: 'POST',
        headers: { 'x-session-id': sessionId },
        body: {
          ownerId,
          objectKey: 'public/readme.txt',
          contentType: 'text/plain',
          visibility: 'PUBLIC',
          contentBase64: Buffer.from('hello public').toString('base64'),
        },
      });
      expect(publicUpload.status).toBe(201);

      const privateUpload = await app.request('/api/v1/storage/files', {
        method: 'POST',
        headers: { 'x-session-id': sessionId },
        body: {
          ownerId,
          objectKey: 'private/secret.txt',
          contentType: 'text/plain',
          visibility: 'PRIVATE',
          contentBase64: Buffer.from('hello private').toString('base64'),
        },
      });
      expect(privateUpload.status).toBe(201);

      const publicGet = await app.request('/api/v1/storage/files/public/readme.txt');
      expect(publicGet.status).toBe(200);
      expect(Buffer.from(String(objectOf(publicGet.body).contentBase64), 'base64').toString()).toBe(
        'hello public',
      );

      const privateDenied = await app.request('/api/v1/storage/files/private/secret.txt');
      expect(privateDenied.status).toBe(401);
      expect(objectOf(privateDenied.body).code).toBe('AUTH.SESSION_EXPIRED');

      const privateAllowed = await app.request('/api/v1/storage/files/private/secret.txt', {
        headers: { 'x-session-id': sessionId },
      });
      expect(privateAllowed.status).toBe(200);
      expect(objectOf(privateAllowed.body).objectKey).toBe('private/secret.txt');
      expect(
        Buffer.from(String(objectOf(privateAllowed.body).contentBase64), 'base64').toString(),
      ).toBe('hello private');
    } finally {
      await app.close();
    }
  });

  it('keeps the direct storage adapter and service compatible with domain files', async () => {
    const adapter = new InMemoryS3StorageAdapter({
      endpoint: 'http://localhost:9000',
      publicBucket: 'public-bucket',
      privateBucket: 'private-bucket',
    });
    const repository = new InMemoryStoredFileRepository();
    const service = new StorageService(adapter, repository);
    const stored = StoredFileEntityService.createStoredFile({
      id: 'file-id',
      ownerId: 'user-1',
      objectKey: 'public/direct.txt',
      contentType: 'text/plain',
      sizeBytes: 4,
      visibility: 'PUBLIC',
      createdAt: new Date().toISOString(),
    });
    await service.upload({
      ownerId: stored.ownerId,
      objectKey: stored.objectKey,
      contentType: stored.contentType,
      visibility: stored.visibility,
      content: new Uint8Array([1, 2, 3, 4]),
      id: stored.id,
      createdAt: stored.createdAt,
    });
    expect(await adapter.get(stored.objectKey)).toEqual(new Uint8Array([1, 2, 3, 4]));
    expect(await service.getMetadata(stored.objectKey)).not.toBeNull();
  });
});
