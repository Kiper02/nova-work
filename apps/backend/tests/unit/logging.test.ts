import { describe, expect, it, vi } from 'vitest';
import { createLogEvent } from '../../src/Core/Domain/Shared/Events/LogEvent.js';
import { LoggerService } from '../../src/Infrastructure/Logging/LoggerService.js';
import { AxiomSubscriber } from '../../src/Infrastructure/Logging/Subscribers/AxiomLogSubscriber.js';
import { ConsoleLogSubscriber } from '../../src/Infrastructure/Logging/Subscribers/ConsoleLogSubscriber.js';
import { S3BatchSubscriber } from '../../src/Infrastructure/Logging/Subscribers/S3BatchLogSubscriber.js';

describe('logging', () => {
  it('creates structured log events with all data-model fields and redacts payload', () => {
    const event = createLogEvent({
      level: 'INFO',
      eventType: 'user.login',
      correlationId: 'corr-123',
      payload: {
        userId: 'u1',
        password: 'secret',
        token: 'abc',
        sessionId: 'sid',
        nested: { requisites: '4111', safe: 'ok' },
      },
    });

    expect(event.id).toEqual(expect.any(String));
    expect(event.timestamp).toEqual(expect.any(String));
    expect(Date.parse(event.timestamp)).not.toBeNaN();
    expect(event.level).toBe('INFO');
    expect(event.eventType).toBe('user.login');
    expect(event.correlationId).toBe('corr-123');
    expect(event.payload).toEqual({
      userId: 'u1',
      password: '[REDACTED]',
      token: '[REDACTED]',
      sessionId: '[REDACTED]',
      nested: { requisites: '[REDACTED]', safe: 'ok' },
    });
  });

  it('preserves correlationId through logger emission and subscriber delivery', () => {
    const logger = new LoggerService();
    const received: string[] = [];
    logger.subscribe({
      name: 'capture',
      onLog: (event) => {
        received.push(event.correlationId);
      },
    });

    const event = logger.emit({
      level: 'WARN',
      eventType: 'test.event',
      correlationId: 'corr-delivery',
      payload: { password: 'hidden' },
    });

    expect(event.correlationId).toBe('corr-delivery');
    expect(received).toEqual(['corr-delivery']);
    expect(event.payload.password).toBe('[REDACTED]');
  });

  it('console subscriber writes structured JSON', () => {
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const subscriber = new ConsoleLogSubscriber();
    const event = createLogEvent({
      level: 'DEBUG',
      eventType: 'console.test',
      correlationId: 'corr-console',
      payload: { ok: true },
    });

    subscriber.onLog(event);

    expect(write).toHaveBeenCalledWith(`${JSON.stringify(event)}\n`);
    write.mockRestore();
  });

  it('axiom subscriber batches and delivers redacted events', async () => {
    const delivered: unknown[][] = [];
    const subscriber = new AxiomSubscriber({
      token: 'token',
      dataset: 'dataset',
      batchSize: 2,
      deliver: (events) => {
        delivered.push([...events]);
      },
    });

    subscriber.onLog(
      createLogEvent({
        level: 'INFO',
        eventType: 'a',
        correlationId: 'corr-a',
        payload: { sessionId: 's1' },
      }),
    );
    expect(delivered).toHaveLength(0);

    subscriber.onLog(
      createLogEvent({
        level: 'INFO',
        eventType: 'b',
        correlationId: 'corr-b',
        payload: { token: 't1' },
      }),
    );
    await Promise.resolve();

    expect(delivered).toHaveLength(1);
    expect(delivered[0]).toHaveLength(2);
    expect(delivered[0]?.[0]).toMatchObject({ correlationId: 'corr-a' });
    expect((delivered[0]?.[0] as { payload: Record<string, unknown> }).payload.sessionId).toBe(
      '[REDACTED]',
    );
  });

  it('s3 batch subscriber archives on schedule/flush with redacted payload', async () => {
    const archived: Array<{ bucket: string; key: string; events: readonly unknown[] }> = [];
    const subscriber = new S3BatchSubscriber({
      bucket: 'logs-bucket',
      prefix: 'backend/logs',
      batchSize: 10,
      archive: (bucket, key, events) => {
        archived.push({ bucket, key, events });
      },
    });

    subscriber.onLog(
      createLogEvent({
        level: 'ERROR',
        eventType: 'system.error',
        correlationId: 'corr-s3',
        payload: { requisites: 'raw', message: 'boom' },
      }),
    );
    expect(archived).toHaveLength(0);

    const flushed = await subscriber.flush();

    expect(flushed).toHaveLength(1);
    expect(archived).toHaveLength(1);
    expect(archived[0]?.bucket).toBe('logs-bucket');
    expect(archived[0]?.key).toContain('backend/logs/');
    expect(flushed[0]?.payload.requisites as string).toBe('[REDACTED]');
  });
});
