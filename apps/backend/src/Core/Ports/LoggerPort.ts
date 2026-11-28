import type { LogEvent } from '../Domain/Shared/Events/LogEvent.js';

export interface LoggerPort {
  log(event: LogEvent): void;
}

export interface LogSubscriber {
  readonly name: string;
  onLog(event: LogEvent): void;
}

export type SubscriberErrorHandler = (error: unknown, subscriber: LogSubscriber) => void;
