import type { PaginationParams } from './pagination-params.js';

export class PaginatedResult<T> {
  constructor(
    public readonly data: T[],
    public readonly total: number,
    public readonly params: PaginationParams,
  ) {}

  get totalPages(): number {
    return Math.ceil(this.total / this.params.limit);
  }

  get hasNext(): boolean {
    return this.params.page < this.totalPages;
  }

  get hasPrev(): boolean {
    return this.params.page > 1;
  }
}
