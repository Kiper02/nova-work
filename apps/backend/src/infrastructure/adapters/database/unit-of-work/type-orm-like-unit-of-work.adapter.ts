import type { JsonValue } from '../../../../core/domain/Shared/exceptions/error-code.js';
import type { DomainEvent } from '../../../../core/domain/Shared/events/domain-event.js';
import type { EventDispatcherPort } from '../../../../core/ports/event-dispatcher.port.js';
import type { IUnitOfWork } from '../../../../core/ports/unit-of-work.port.js';
import type {
  UnitOfWorkContext,
  UnitOfWorkOperation,
} from '../../../../core/ports/unit-of-work.port.types.js';
import { flush, rollbackOperations, tracked } from './unit-of-work.internals.js';

export class TypeOrmLikeUnitOfWorkAdapter implements IUnitOfWork {
  private readonly records = new Map<string, JsonValue>();

  constructor(private readonly dispatcher: EventDispatcherPort | undefined = undefined) {}

  read(key: string): JsonValue | undefined {
    return this.records.get(key);
  }

  writeOperation(key: string, value: JsonValue): UnitOfWorkOperation {
    const previous = this.records.get(key);
    return {
      name: `write:${key}`,
      apply: () => {
        this.records.set(key, value);
      },
      rollback: () => {
        if (previous === undefined) {
          this.records.delete(key);
        } else {
          this.records.set(key, previous);
        }
      },
    };
  }

  async run<T>(work: (context: UnitOfWorkContext) => T | Promise<T>): Promise<T> {
    const applied: UnitOfWorkOperation[] = [];
    const applies: Promise<void>[] = [];
    const events: DomainEvent[] = [];
    const context: UnitOfWorkContext = {
      stage: (operation) => {
        applied.push(operation);
        applies.push(tracked(operation.apply()));
      },
      addEvent: (event) => {
        events.push(event);
      },
    };
    let result: T;
    try {
      result = await work(context);
      await flush(applies);
    } catch (error) {
      await rollbackOperations(applied);
      throw error;
    }
    if (this.dispatcher !== undefined) {
      this.dispatcher.dispatch(events);
    }
    return result;
  }
}
