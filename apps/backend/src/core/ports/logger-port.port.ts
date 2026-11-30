import type { LogEvent } from '../domain/Shared/events/log-event.js';
import type { LogCall } from './logger.port.types.js';
import type { LogSubscriber } from './log-subscriber.port.js';

export abstract class LoggerPort {
  abstract subscribe(subscriber: LogSubscriber): () => void;
  abstract log(event: LogEvent): void;
  abstract debug(call: LogCall): LogEvent;
  abstract info(call: LogCall): LogEvent;
  abstract warn(call: LogCall): LogEvent;
  abstract error(call: LogCall): LogEvent;
}
