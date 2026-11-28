import type { DomainEvent } from '../../Core/Domain/Shared/Events/DomainEvent.js';
import type {
  DispatcherErrorHandler,
  DomainEventHandler,
  EventDispatcherPort,
} from '../../Core/Ports/EventDispatcherPort.js';

export class PostCommitDispatcher implements EventDispatcherPort {
  private readonly handlers: DomainEventHandler[] = [];
  private readonly onHandlerError: DispatcherErrorHandler;

  constructor(onHandlerError: DispatcherErrorHandler = () => undefined) {
    this.onHandlerError = onHandlerError;
  }

  subscribe(handler: DomainEventHandler): () => void {
    this.handlers.push(handler);
    return () => {
      const index = this.handlers.indexOf(handler);
      if (index >= 0) {
        this.handlers.splice(index, 1);
      }
    };
  }

  dispatch(events: readonly DomainEvent[]): void {
    for (const event of events) {
      for (const handler of [...this.handlers]) {
        try {
          handler(event);
        } catch (error) {
          this.onHandlerError(error, event);
        }
      }
    }
  }
}
