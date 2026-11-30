import {
  createLogEvent,
  type LogEvent,
  type LogEventInput,
} from '../../../core/domain/Shared/events/log-event.js';
import type { LoggerPort } from '../../../core/ports/logger-port.port.js';
import type { LogSubscriber } from '../../../core/ports/log-subscriber.port.js';
import type { LogCall, SubscriberErrorHandler } from '../../../core/ports/logger.port.types.js';

export class LoggerService implements LoggerPort {
  private readonly subscribers: LogSubscriber[] = [];
  private readonly onSubscriberError: SubscriberErrorHandler;

  constructor(onSubscriberError: SubscriberErrorHandler = () => undefined) {
    this.onSubscriberError = onSubscriberError;
  }

  subscribe(subscriber: LogSubscriber): () => void {
    this.subscribers.push(subscriber);
    return () => {
      const index = this.subscribers.indexOf(subscriber);
      if (index >= 0) {
        this.subscribers.splice(index, 1);
      }
    };
  }

  log(event: LogEvent): void {
    for (const subscriber of [...this.subscribers]) {
      try {
        subscriber.onLog(event);
      } catch (error) {
        this.onSubscriberError(error, subscriber);
      }
    }
  }

  emit(input: LogEventInput): LogEvent {
    const event = createLogEvent(input);
    this.log(event);
    return event;
  }

  debug(call: LogCall): LogEvent {
    return this.emit({
      level: 'DEBUG',
      eventType: call.eventType,
      correlationId: call.correlationId,
      ...(call.payload === undefined ? {} : { payload: call.payload }),
    });
  }

  info(call: LogCall): LogEvent {
    return this.emit({
      level: 'INFO',
      eventType: call.eventType,
      correlationId: call.correlationId,
      ...(call.payload === undefined ? {} : { payload: call.payload }),
    });
  }

  warn(call: LogCall): LogEvent {
    return this.emit({
      level: 'WARN',
      eventType: call.eventType,
      correlationId: call.correlationId,
      ...(call.payload === undefined ? {} : { payload: call.payload }),
    });
  }

  error(call: LogCall): LogEvent {
    return this.emit({
      level: 'ERROR',
      eventType: call.eventType,
      correlationId: call.correlationId,
      ...(call.payload === undefined ? {} : { payload: call.payload }),
    });
  }
}
