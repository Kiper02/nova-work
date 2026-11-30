import type { DomainEvent } from '../domain/Shared/events/domain-event.js';

export type DomainEventHandler = (event: DomainEvent) => void;

export type DispatcherErrorHandler = (error: unknown, event: DomainEvent) => void;
