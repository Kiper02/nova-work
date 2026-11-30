import type { DomainEvent } from '../../../../core/domain/Shared/events/domain-event.js';
import type { EventDispatcherPort } from '../../../../core/ports/event-dispatcher.port.js';
import type { DomainEventHandler } from '../../../../core/ports/event-dispatcher.port.types.js';
import { STORED_FILE_CREATED_EVENT } from './stored-file.subscriber.constants.js';
import type { LoggerService } from '../../logging/logger.service.js';

export class StoredFileSubscriber {
  private unsubscribe?: (() => void) | undefined;

  constructor(
    private readonly dispatcher: EventDispatcherPort,
    private readonly logger: LoggerService,
  ) {}

  register(): void {
    if (this.unsubscribe !== undefined) {
      return;
    }
    const handler: DomainEventHandler = (event: DomainEvent) => {
      if (event.eventType !== STORED_FILE_CREATED_EVENT) {
        return;
      }
      this.logger.emit({
        level: 'INFO',
        eventType: STORED_FILE_CREATED_EVENT,
        correlationId: event.correlationId,
        payload: event.payload,
      });
    };
    this.unsubscribe = this.dispatcher.subscribe(handler);
  }

  unregister(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }
}
