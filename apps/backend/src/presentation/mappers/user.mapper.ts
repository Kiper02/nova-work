import type { ChangeLocaleRequest } from '@shared/schemas/locale.js';
import type {
  ChangeLocaleInput,
  ChangeLocaleResult,
} from '../../core/use-cases/user/change-locale.use-case.types.js';
import type { JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import { HttpMapper } from './http.mapper.js';

export class UserMapper {
  static toChangeLocaleInput(
    userId: string,
    data: ChangeLocaleRequest,
    correlationId?: string,
  ): ChangeLocaleInput {
    return {
      userId,
      locale: data.locale,
      ...(correlationId === undefined ? {} : { correlationId }),
    };
  }

  static toResponse(result: ChangeLocaleResult): JsonValue {
    return HttpMapper.toJsonBody({
      id: result.userId,
      locale: result.locale,
      updatedAt: result.updatedAt,
    });
  }
}
