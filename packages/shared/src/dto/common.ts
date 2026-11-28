import type { Locale } from '../constants/index.js';

export interface PaginationQuery {
  readonly limit?: number;
  readonly offset?: number;
}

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
