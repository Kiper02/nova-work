import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';

export function stageMapWrite<T>(
  context: UnitOfWorkContext,
  store: Map<string, T>,
  key: string,
  value: T,
): void {
  const previous = store.get(key);
  context.stage({
    name: `payments:write:${key}`,
    apply: () => {
      store.set(key, value);
    },
    rollback: () => {
      if (previous === undefined) {
        store.delete(key);
      } else {
        store.set(key, previous);
      }
    },
  });
}
