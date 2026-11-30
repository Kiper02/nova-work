import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';
import type { LogSubscriber } from '../../../core/ports/log-subscriber.port.js';
import type { ConsoleLike } from './console.subscriber.types.js';

export class ConsoleLogSubscriber implements LogSubscriber {
  readonly name = 'console';

  constructor(private readonly output: ConsoleLike = process.stdout) {}

  onLog(event: LogEvent): void {
    this.output.write(`${JSON.stringify(event)}\n`);
  }
}
