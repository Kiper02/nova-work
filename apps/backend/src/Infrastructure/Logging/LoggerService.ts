import {
  createLogEvent,
  type LogEvent,
  type LogEventInput,
} from '../../Core/Domain/Shared/Events/LogEvent.js';
import type {
  LoggerPort,
  LogSubscriber,
  SubscriberErrorHandler,
} from '../../Core/Ports/LoggerPort.js';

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

  debug(eventType: string, correlationId: string, payload?: LogEventInput['payload']): LogEvent {
    return this.emit(
      payload === undefined
        ? { level: 'DEBUG', eventType, correlationId }
        : { level: 'DEBUG', eventType, correlationId, payload },
    );
  }

  info(eventType: string, correlationId: string, payload?: LogEventInput['payload']): LogEvent {
    return this.emit(
      payload === undefined
        ? { level: 'INFO', eventType, correlationId }
        : { level: 'INFO', eventType, correlationId, payload },
    );
  }

  warn(eventType: string, correlationId: string, payload?: LogEventInput['payload']): LogEvent {
    return this.emit(
      payload === undefined
        ? { level: 'WARN', eventType, correlationId }
        : { level: 'WARN', eventType, correlationId, payload },
    );
  }

  error(eventType: string, correlationId: string, payload?: LogEventInput['payload']): LogEvent {
    return this.emit(
      payload === undefined
        ? { level: 'ERROR', eventType, correlationId }
        : { level: 'ERROR', eventType, correlationId, payload },
    );
  }
}
