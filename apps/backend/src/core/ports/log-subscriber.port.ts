import type { LogEvent } from '../domain/Shared/events/log-event.js';

export abstract class LogSubscriber {
  abstract readonly name: string;
  abstract onLog(event: LogEvent): void;
}
