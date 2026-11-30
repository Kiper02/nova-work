import type { UnitOfWorkContext } from './unit-of-work.port.types.js';

export abstract class IUnitOfWork {
  abstract run<T>(work: (context: UnitOfWorkContext) => T | Promise<T>): Promise<T>;
}
