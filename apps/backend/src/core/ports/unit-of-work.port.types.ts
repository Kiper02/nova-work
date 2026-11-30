import type { DomainEvent } from '../domain/Shared/events/domain-event.js';

export interface UnitOfWorkOperation {
  readonly name: string;
  readonly apply: () => void | Promise<void>;
  readonly rollback: () => void | Promise<void>;
}

export interface UnitOfWorkContext {
  stage(operation: UnitOfWorkOperation): void;
  addEvent(event: DomainEvent): void;
}
