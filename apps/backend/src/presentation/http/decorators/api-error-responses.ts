import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../dto/common/api-error-response.dto.js';

const ERROR_DESCRIPTIONS: Readonly<Record<number, string>> = {
  400: 'Request rejected by application rules',
  401: 'Session missing, expired, or CSRF token invalid',
  403: 'Authenticated user is not allowed to perform this action',
  404: 'Resource not found',
  409: 'Conflict with current resource state',
  422: 'Validation failed',
  500: 'Unexpected server error',
  503: 'External dependency unavailable',
};

export function ApiErrorResponses(statuses: readonly number[]) {
  return applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({
        status,
        description: ERROR_DESCRIPTIONS[status] ?? 'Error',
        type: ApiErrorResponseDto,
      }),
    ),
  );
}
