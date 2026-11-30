import type { PaginationParams } from '../../domain/Shared/value-objects/pagination-params.js';

export interface ListBeneficiariesCommand {
  readonly userId: string;
  readonly pagination: PaginationParams;
}
