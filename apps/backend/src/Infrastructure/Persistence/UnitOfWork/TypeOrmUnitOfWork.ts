import type { JsonValue } from '../../../Core/Domain/Shared/Enums/ErrorCode.js';
import type { DomainEvent } from '../../../Core/Domain/Shared/Events/DomainEvent.js';
import type { EventDispatcherPort } from '../../../Core/Ports/EventDispatcherPort.js';
import type {
  IUnitOfWork,
  UnitOfWorkContext,
  UnitOfWorkOperation,
} from '../../../Core/Ports/UnitOfWorkPort.js';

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
    const events: DomainEvent[] = [];
    const context: UnitOfWorkContext = {
      stage: (operation) => {
        applied.push(operation);
        operation.apply();
      },
      addEvent: (event) => {
        events.push(event);
      },
    };
    let result: T;
    try {
      result = await work(context);
    } catch (error) {
      for (const operation of applied.reverse()) {
        operation.rollback();
      }
      throw error;
    }
    if (this.dispatcher !== undefined) {
      this.dispatcher.dispatch(events);
    }
    return result;
  }
}
