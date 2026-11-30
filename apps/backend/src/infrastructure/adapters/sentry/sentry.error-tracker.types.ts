import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';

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

export interface SentryNodeSdkPort {
  init(options: { dsn: string; environment: string }): void;
  captureMessage(message: string, options?: unknown): string | undefined;
}

export interface SentryNodeTrackerOptions {
  readonly dsn: string;
  readonly environment: string;
  readonly sdk?: SentryNodeSdkPort | undefined;
  readonly minimumLevel?: LogEvent['level'] | undefined;
}
