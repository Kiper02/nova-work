import type { LogEvent } from '../../../Core/Domain/Shared/Events/LogEvent.js';
import type { LogSubscriber } from '../../../Core/Ports/LoggerPort.js';

export interface ConsoleLike {
  write(chunk: string): boolean;
}

export class ConsoleLogSubscriber implements LogSubscriber {
  readonly name = 'console';

  constructor(private readonly output: ConsoleLike = process.stdout) {}

  onLog(event: LogEvent): void {
    this.output.write(`${JSON.stringify(event)}\n`);
  }
}
