import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';
import { redactPayload } from '../logging/log-redact.js';
import type { SentryTrackerOptions, TrackerEvent } from './sentry.error-tracker.types.js';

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
