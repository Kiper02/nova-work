import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import { isJsonValue, type JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import type { JsonBodyOptions } from './http.mapper.types.js';

export type { JsonBodyOptions } from './http.mapper.types.js';

export class HttpMapper {
  static toJsonBody(value: unknown, options: JsonBodyOptions = {}): JsonValue {
    if (isJsonValue(value)) {
      return value;
    }
    const code = options.code ?? 'SYSTEM.UNEXPECTED';
    throw new ApplicationError(
      code,
      code === 'SYSTEM.VALIDATION_FAILED' ? { field: options.field ?? 'response' } : {},
    );
  }
}
