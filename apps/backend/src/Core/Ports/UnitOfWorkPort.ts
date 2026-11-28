import type { DomainEvent } from '../Domain/Shared/Events/DomainEvent.js';

export interface UnitOfWorkOperation {
  readonly name: string;
  readonly apply: () => void;
  readonly rollback: () => void;
}

export interface UnitOfWorkContext {
  stage(operation: UnitOfWorkOperation): void;
  addEvent(event: DomainEvent): void;
}

export interface IUnitOfWork {
  run<T>(work: (context: UnitOfWorkContext) => T | Promise<T>): Promise<T>;
}
