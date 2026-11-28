import type { DomainEvent } from '../../../Core/Domain/Shared/Events/DomainEvent.js';
import type {
  DomainEventHandler,
  EventDispatcherPort,
} from '../../../Core/Ports/EventDispatcherPort.js';
import type { LoggerService } from '../../Logging/LoggerService.js';

export const STORED_FILE_CREATED_EVENT = 'storage.file.created';

export interface StoredFileCreatedPayload {
  readonly id: string;
  readonly ownerId: string;
  readonly objectKey: string;
  readonly visibility: 'PUBLIC' | 'PRIVATE';
  readonly sizeBytes: number;
}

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
