import { ApplicationError } from '../exceptions/application-error.js';

export class PaginationParams {
  constructor(
    public readonly page: number,
    public readonly limit: number,
  ) {
    if (!Number.isInteger(page) || page < 1) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'page' });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'limit' });
    }
  }

  get skip(): number {
    return (this.page - 1) * this.limit;
  }

  get take(): number {
    return this.limit;
  }
}
