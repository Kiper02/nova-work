import { randomUUID } from 'node:crypto';
import type { AgreementDto } from '@shared/dto/agreement.js';
import {
  AgreementDtoSchema,
  cancelAgreementSchema,
  listMyAgreementsQuerySchema,
  rejectAgreementSchema,
} from '@shared/schemas/agreement.js';
import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import { isJsonValue, type JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import type { PaginatedResult } from '../../core/domain/Shared/value-objects/paginated-result.js';
import { StatusEventFactory } from '../../core/domain/Shared/events/status-event.factory.js';
import type { AcceptCompletionCommand } from '../../core/use-cases/agreement/accept-completion.use-case.types.js';
import type {
  ListMyAgreementsCommand,
  MyAgreementListItem,
} from '../../core/use-cases/agreement/list-my-agreements.use-case.types.js';
import type { CancelAgreementCommand } from '../../core/use-cases/agreement/cancel-agreement.use-case.types.js';
import type { ConfirmAgreementCommand } from '../../core/use-cases/agreement/confirm-agreement.use-case.types.js';
import type { CreateAgreementFromResponseCommand } from '../../core/use-cases/agreement/create-agreement-from-response.use-case.types.js';
import type { RejectAgreementCommand } from '../../core/use-cases/agreement/reject-agreement.use-case.types.js';
import type { SubmitCompletionCommand } from '../../core/use-cases/agreement/submit-completion.use-case.types.js';
import type { HttpRequestLike } from '../http/request.js';
import { SessionHttpSupport } from '../http/session-http.support.js';
import { PaginationFormatter } from '../utils/pagination-formatter.js';
import { HttpMapper } from './http.mapper.js';

const RESPONSE_BODY_OPTIONS = { code: 'SYSTEM.VALIDATION_FAILED', field: 'agreement' } as const;

function firstField(issues: readonly { readonly path: readonly (string | number)[] }[]): string {
  const path = issues[0]?.path;
  return path === undefined || path.length === 0 ? 'request' : String(path[0]);
}

function parseReason(body: unknown, schema: typeof rejectAgreementSchema): string {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApplicationError('AGREEMENTS.INVALID_FIELD', {
      field: firstField(parsed.error.issues),
    });
  }
  return parsed.data.reason;
}

export class AgreementMapper {
  static toCorrelationId(request: HttpRequestLike): string {
    return SessionHttpSupport.readHeader(request.headers, 'x-correlation-id') ?? randomUUID();
  }

  static toAcceptInput(
    responseId: string,
    customerId: string,
    request: HttpRequestLike,
  ): CreateAgreementFromResponseCommand {
    return {
      responseId,
      customerId,
      correlationId: AgreementMapper.toCorrelationId(request),
    };
  }

  static toConfirmInput(
    agreementId: string,
    userId: string,
    request: HttpRequestLike,
  ): ConfirmAgreementCommand {
    return {
      agreementId,
      userId,
      correlationId: AgreementMapper.toCorrelationId(request),
    };
  }

  static toRejectInput(
    agreementId: string,
    userId: string,
    body: unknown,
    request: HttpRequestLike,
  ): RejectAgreementCommand {
    return {
      agreementId,
      userId,
      reason: parseReason(body, rejectAgreementSchema),
      correlationId: AgreementMapper.toCorrelationId(request),
    };
  }

  static toCancelInput(
    agreementId: string,
    userId: string,
    body: unknown,
    request: HttpRequestLike,
  ): CancelAgreementCommand {
    return {
      agreementId,
      userId,
      reason: parseReason(body, cancelAgreementSchema),
      correlationId: AgreementMapper.toCorrelationId(request),
    };
  }

  static toCompletionInput(
    agreementId: string,
    userId: string,
    request: HttpRequestLike,
  ): SubmitCompletionCommand {
    return {
      agreementId,
      userId,
      correlationId: AgreementMapper.toCorrelationId(request),
    };
  }

  static toAcceptCompletionInput(
    agreementId: string,
    userId: string,
    request: HttpRequestLike,
  ): AcceptCompletionCommand {
    return {
      agreementId,
      userId,
      correlationId: AgreementMapper.toCorrelationId(request),
    };
  }

  static toListMineInput(userId: string, query: unknown): ListMyAgreementsCommand {
    const parsed = listMyAgreementsQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: firstField(parsed.error.issues),
      });
    }
    return { userId, query: parsed.data };
  }

  static toResponse(value: unknown): JsonValue {
    if (!isJsonValue(value)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'agreement' });
    }
    const agreement = AgreementDtoSchema.parse(value);
    return HttpMapper.toJsonBody(
      {
        ...agreement,
        statusEvents: StatusEventFactory.sortStatusEvents(
          agreement.statusEvents.map((event) => StatusEventFactory.statusEventFromDto(event)),
        ).map((event) => StatusEventFactory.statusEventToDto(event)),
      },
      RESPONSE_BODY_OPTIONS,
    );
  }

  static toAgreementDto(value: unknown): AgreementDto {
    return AgreementDtoSchema.parse(value);
  }

  static toMyPaginatedResponse(result: PaginatedResult<MyAgreementListItem>): JsonValue {
    const formatted = PaginationFormatter.format(result, (agreement) => {
      const parsed = AgreementDtoSchema.passthrough().parse(agreement);
      return {
        ...parsed,
        statusEvents: StatusEventFactory.sortStatusEvents(
          parsed.statusEvents.map((event) => StatusEventFactory.statusEventFromDto(event)),
        ).map((event) => StatusEventFactory.statusEventToDto(event)),
      };
    });
    return HttpMapper.toJsonBody(formatted, RESPONSE_BODY_OPTIONS);
  }
}
