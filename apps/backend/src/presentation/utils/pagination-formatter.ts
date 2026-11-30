import type { PaginatedResult } from '../../core/domain/Shared/value-objects/paginated-result.js';
import { PaginatedResponseDto } from '../http/dto/pagination/paginated-response.dto.js';
import { PaginationMapper } from '../mappers/pagination.mapper.js';

export class PaginationFormatter {
  static format<T, R>(
    paginatedResult: PaginatedResult<T>,
    mapper: (entity: T) => R,
  ): PaginatedResponseDto<R> {
    const response = new PaginatedResponseDto<R>();
    response.data = paginatedResult.data.map(mapper);
    response.meta = PaginationMapper.toMeta(paginatedResult);
    return response;
  }

  static async formatAsync<T, R>(
    paginatedResult: PaginatedResult<T>,
    mapper: (entity: T) => Promise<R>,
  ): Promise<PaginatedResponseDto<R>> {
    const response = new PaginatedResponseDto<R>();
    response.data = await Promise.all(paginatedResult.data.map(mapper));
    response.meta = PaginationMapper.toMeta(paginatedResult);
    return response;
  }
}

