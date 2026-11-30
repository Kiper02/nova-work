import type { LogEvent } from '../domain/Shared/events/log-event.js';
import type { LogSubscriber } from './log-subscriber.port.js';

export interface LogCall {
  readonly eventType: string;
  readonly correlationId: string;
  readonly payload?: LogEvent['payload'];
}

export type SubscriberErrorHandler = (error: unknown, subscriber: LogSubscriber) => void;
