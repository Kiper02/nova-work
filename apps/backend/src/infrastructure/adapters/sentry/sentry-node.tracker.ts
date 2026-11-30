import * as Sentry from '@sentry/node';
import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';
import type { LogSubscriber } from '../../../core/ports/log-subscriber.port.js';
import { redactPayload } from '../logging/log-redact.js';
import type { SentryNodeSdkPort, SentryNodeTrackerOptions } from './sentry.error-tracker.types.js';

const LEVEL_RANK: Readonly<Record<LogEvent['level'], number>> = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

const PLACEHOLDER_DSN_PATTERN =
  /(placeholder|replace|change[-_]?me|your[-_]|example|dummy|localhost|invalid|xxx+)/i;

function isRealDsn(dsn: string): boolean {
  const normalized = dsn.trim();
  return normalized.length > 0 && !PLACEHOLDER_DSN_PATTERN.test(normalized);
}

function sentryLevel(level: LogEvent['level']): 'debug' | 'info' | 'warning' | 'error' {
  if (level === 'DEBUG') {
    return 'debug';
  }
  if (level === 'INFO') {
    return 'info';
  }
  if (level === 'WARN') {
    return 'warning';
  }
  return 'error';
}

const defaultSentrySdk: SentryNodeSdkPort = {
  init: (options) => {
    Sentry.init(options);
  },
  captureMessage: (message, options) =>
    Sentry.captureMessage(message, options as Parameters<typeof Sentry.captureMessage>[1]),
};

export class SentryNodeTracker implements LogSubscriber {
  readonly name = 'sentry-node';

  private readonly dsn: string;
  private readonly environment: string;
  private readonly sdk: SentryNodeSdkPort;
  private readonly minimumLevel: LogEvent['level'];
  private readonly enabled: boolean;
  private started = false;

  constructor(options: SentryNodeTrackerOptions) {
    this.dsn = options.dsn;
    this.environment = options.environment;
    this.sdk = options.sdk ?? defaultSentrySdk;
    this.minimumLevel = options.minimumLevel ?? 'WARN';
    this.enabled = isRealDsn(options.dsn);
  }

  start(): void {
    if (!this.enabled || this.started) {
      return;
    }
    this.sdk.init({ dsn: this.dsn, environment: this.environment });
    this.started = true;
  }

  onLog(event: LogEvent): void {
    if (LEVEL_RANK[event.level] < LEVEL_RANK[this.minimumLevel]) {
      return;
    }
    this.capture(event);
  }

  capture(event: LogEvent): string | null {
    if (!this.enabled) {
      return null;
    }
    this.start();
    try {
      const payload = redactPayload(event.payload);
      return (
        this.sdk.captureMessage(`[${event.level}] ${event.eventType}`, {
          level: sentryLevel(event.level),
          contexts: {
            nova: {
              eventType: event.eventType,
              correlationId: event.correlationId,
              timestamp: event.timestamp,
            },
          },
          extra: { ...payload },
        }) ?? null
      );
    } catch {
      return null;
    }
  }
}
