import type { DomainEvent } from '../domain/Shared/events/domain-event.js';
import type { DomainEventHandler } from './event-dispatcher.port.types.js';

export abstract class EventDispatcherPort {
  abstract dispatch(events: readonly DomainEvent[]): void;
  abstract subscribe(handler: DomainEventHandler): () => void;
}
