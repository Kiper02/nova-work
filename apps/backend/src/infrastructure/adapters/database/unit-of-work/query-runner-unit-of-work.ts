import type { DataSource, QueryRunner } from 'typeorm';
import type { DomainEvent } from '../../../../core/domain/Shared/events/domain-event.js';
import type { EventDispatcherPort } from '../../../../core/ports/event-dispatcher.port.js';
import type { IUnitOfWork } from '../../../../core/ports/unit-of-work.port.js';
import type {
  UnitOfWorkContext,
  UnitOfWorkOperation,
} from '../../../../core/ports/unit-of-work.port.types.js';
import { flush, rollbackOperations, tracked } from './unit-of-work.internals.js';

export class QueryRunnerUnitOfWork implements IUnitOfWork {
  constructor(
    private readonly dataSource: DataSource,
    private readonly dispatcher: EventDispatcherPort | undefined = undefined,
  ) {}

  async run<T>(work: (context: UnitOfWorkContext) => T | Promise<T>): Promise<T> {
    const queryRunner = this.dataSource.createQueryRunner();
    const applied: UnitOfWorkOperation[] = [];
    const applies: Promise<void>[] = [];
    const events: DomainEvent[] = [];
    let committed = false;

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      try {
        const context: UnitOfWorkContext = {
          stage: (operation) => {
            applied.push(operation);
            applies.push(tracked(operation.apply()));
          },
          addEvent: (event) => {
            events.push(event);
          },
        };
        const result = await work(context);
        await flush(applies);
        await queryRunner.commitTransaction();
        committed = true;
        if (this.dispatcher !== undefined) {
          this.dispatcher.dispatch(events);
        }
        return result;
      } catch (error) {
        await this.rollback(queryRunner, applied, committed);
        throw error;
      }
    } finally {
      await queryRunner.release();
    }
  }

  private async rollback(
    queryRunner: QueryRunner,
    applied: readonly UnitOfWorkOperation[],
    committed: boolean,
  ): Promise<void> {
    if (committed) {
      return;
    }
    try {
      await queryRunner.rollbackTransaction();
    } catch (rollbackError) {
      void rollbackError;
    }
    await rollbackOperations(applied);
  }
}
