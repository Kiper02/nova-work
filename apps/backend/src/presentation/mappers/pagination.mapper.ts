import { paginationQuerySchema } from '@shared/schemas/pagination.js';
import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import type { PaginatedResult } from '../../core/domain/Shared/value-objects/paginated-result.js';
import { PaginationParams } from '../../core/domain/Shared/value-objects/pagination-params.js';
import { PaginationMetaDto } from '../http/dto/pagination/pagination-meta.dto.js';

export class PaginationMapper {
  static toParams(query: unknown): PaginationParams {
    const parsed = paginationQuerySchema.safeParse(query);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue === undefined ? 'query' : String(issue.path[0] ?? 'query');
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field });
    }
    return new PaginationParams(parsed.data.page, parsed.data.limit);
  }

  static toMeta<T>(result: PaginatedResult<T>): PaginationMetaDto {
    const meta = new PaginationMetaDto();
    meta.page = result.params.page;
    meta.limit = result.params.limit;
    meta.total = result.total;
    meta.totalPages = result.totalPages;
    meta.hasNext = result.hasNext;
    meta.hasPrev = result.hasPrev;
    return meta;
  }
}
