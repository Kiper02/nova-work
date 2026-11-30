import type { Locale } from '../constants/index';

export interface PaginationQuery {
  readonly limit?: number;
  readonly offset?: number;
}

export interface PaginationMetaDto {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
  readonly hasPrev: boolean;
}

export interface PaginatedDto<T> {
  readonly data: readonly T[];
  readonly meta: PaginationMetaDto;
}

export type PaginatedResponseDto<T> = PaginatedDto<T>;

export interface RequestContextDto {
  readonly locale?: Locale;
  readonly correlationId?: string;
}

export interface ErrorContextDto {
  readonly [key: string]: string | number | boolean | null;
}

export interface HealthResponseDto {
  readonly status: 'ok';
  readonly uptimeSeconds: number;
}
