import type { JsonValue } from '../../Core/Domain/Shared/Enums/ErrorCode.js';
import type { LogEvent } from '../../Core/Domain/Shared/Events/LogEvent.js';
import { redactPayload } from '../Logging/Redact.js';

export interface SentryTrackerOptions {
  readonly dsn: string;
  readonly environment: string;
  readonly forward?: (event: TrackerEvent) => void | Promise<void>;
}

export interface TrackerEvent {
  readonly service: 'sentry-compatible';
  readonly dsn: string;
  readonly environment: string;
  readonly level: LogEvent['level'];
  readonly eventType: string;
  readonly correlationId: string;
  readonly timestamp: string;
  readonly payload: Readonly<Record<string, JsonValue>>;
}

export class SentryTracker {
  private readonly options: SentryTrackerOptions;

  constructor(options: SentryTrackerOptions) {
    this.options = options;
  }

  capture(event: LogEvent): TrackerEvent | null {
    if (this.options.dsn.trim().length === 0) {
      return null;
    }
    const sanitized: TrackerEvent = {
      service: 'sentry-compatible',
      dsn: this.options.dsn,
      environment: this.options.environment,
      level: event.level,
      eventType: event.eventType,
      correlationId: event.correlationId,
      timestamp: event.timestamp,
      payload: redactPayload(event.payload),
    };
    void this.options.forward?.(sanitized);
    return sanitized;
  }

  captureCritical(event: LogEvent): TrackerEvent | null {
    if (event.level !== 'ERROR') {
      return null;
    }
    return this.capture(event);
  }
}
