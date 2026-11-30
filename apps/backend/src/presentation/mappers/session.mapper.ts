import { PublicSessionListDtoSchema } from '@shared/schemas/session.js';
import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import type { JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import type { PaginatedResult } from '../../core/domain/Shared/value-objects/paginated-result.js';
import type { PaginationParams } from '../../core/domain/Shared/value-objects/pagination-params.js';
import type { Session } from '../../core/domain/Session/entities/session.entity.js';
import type {
  ListSessionsInput,
  PublicSessionView,
} from '../../core/use-cases/session/list-sessions.use-case.types.js';
import type { RevokeSessionInput } from '../../core/use-cases/session/revoke-session.use-case.types.js';
import { PublicSessionDto } from '../http/dto/session/public-session.dto.js';
import type { HttpRequestLike } from '../http/request.js';
import { requestUrl } from '../http/request.js';
import { PaginationFormatter } from '../utils/pagination-formatter.js';
import { HttpMapper } from './http.mapper.js';

const RESPONSE_BODY_OPTIONS = { code: 'SYSTEM.VALIDATION_FAILED', field: 'response' } as const;

export class SessionMapper {
  static toListInput(session: Session, pagination: PaginationParams): ListSessionsInput {
    return { userId: session.userId, pagination };
  }

  static toRevokeInput(session: Session, publicSessionId: string): RevokeSessionInput {
    return { currentSession: session, publicSessionId };
  }

  static toPublicSessionId(request: HttpRequestLike, fromParam?: string): string {
    const pathname = requestUrl(request).split('?')[0] ?? '';
    const segments = pathname.split('/').filter((segment) => segment.length > 0);
    const fromUrl = segments[segments.length - 1];
    const value = fromParam ?? request.params?.id ?? fromUrl;
    if (value === undefined || value.length === 0 || value === 'sessions') {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'sessionId',
        reason: 'missing',
      });
    }
    return fromParam === undefined && request.params?.id === undefined
      ? decodeURIComponent(value)
      : value;
  }

  static toResponse(sessions: unknown): JsonValue {
    return HttpMapper.toJsonBody(PublicSessionListDtoSchema.parse(sessions));
  }

  static toDto(session: PublicSessionView): PublicSessionDto {
    return {
      id: session.id,
      deviceType: session.deviceType,
      ip: session.ip,
      userAgent: session.userAgent,
      createdAt: session.createdAt,
      lastActivityAt: session.lastActivityAt,
    };
  }

  static toPaginatedResponse(result: PaginatedResult<PublicSessionView>): JsonValue {
    const formatted = PaginationFormatter.format(result, SessionMapper.toDto);
    return HttpMapper.toJsonBody(
      {
        data: PublicSessionListDtoSchema.parse(formatted.data),
        meta: formatted.meta,
      },
      RESPONSE_BODY_OPTIONS,
    );
  }
}
