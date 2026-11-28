import type { DomainEvent } from '../Domain/Shared/Events/DomainEvent.js';

export interface EventDispatcherPort {
  dispatch(events: readonly DomainEvent[]): void;
  subscribe(handler: DomainEventHandler): () => void;
}

export type DomainEventHandler = (event: DomainEvent) => void;

export type DispatcherErrorHandler = (error: unknown, event: DomainEvent) => void;
