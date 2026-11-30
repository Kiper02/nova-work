import type { UnitOfWorkOperation } from '../../../../core/ports/unit-of-work.port.types.js';

export function tracked(result: void | Promise<void>): Promise<void> {
  const promise = result === undefined ? Promise.resolve() : Promise.resolve(result);
  promise.catch(() => undefined);
  return promise;
}

export async function flush(applied: readonly Promise<void>[]): Promise<void> {
  for (const result of applied) {
    await result;
  }
}

export async function rollbackOperations(applied: readonly UnitOfWorkOperation[]): Promise<void> {
  for (const operation of [...applied].reverse()) {
    try {
      await operation.rollback();
    } catch (rollbackError) {
      void rollbackError;
    }
  }
}
