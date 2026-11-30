import { randomUUID } from 'node:crypto';
import type { ConversationMessageDto } from '@shared/dto/conversation.js';
import {
  ConversationMessageDtoSchema,
  listMessagesQuerySchema,
  postMessageSchema,
} from '@shared/schemas/conversation.js';
import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import { ConversationDomainError } from '../../core/domain/Conversation/exceptions/conversation-domain.error.js';
import { isJsonValue, type JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import type { PaginatedResult } from '../../core/domain/Shared/value-objects/paginated-result.js';
import type { ConversationMessageRecord } from '../../core/ports/conversation-message-repository.port.types.js';
import type { ListAgreementMessagesCommand } from '../../core/use-cases/conversation/list-agreement-messages.use-case.types.js';
import type { ListTaskMessagesCommand } from '../../core/use-cases/conversation/list-task-messages.use-case.types.js';
import type { SendAgreementMessageCommand } from '../../core/use-cases/conversation/send-agreement-message.use-case.types.js';
import type { SendTaskMessageCommand } from '../../core/use-cases/conversation/send-task-message.use-case.types.js';
import type { HttpRequestLike } from '../http/request.js';
import { SessionHttpSupport } from '../http/session-http.support.js';
import { PaginationFormatter } from '../utils/pagination-formatter.js';
import { HttpMapper } from './http.mapper.js';

const RESPONSE_BODY_OPTIONS = { code: 'SYSTEM.VALIDATION_FAILED', field: 'response' } as const;

function firstField(issues: readonly { readonly path: readonly (string | number)[] }[]): string {
  const path = issues[0]?.path;
  return path === undefined || path.length === 0 ? 'request' : String(path[0]);
}

export class ConversationMapper {
  static toCorrelationId(request: HttpRequestLike): string {
    return SessionHttpSupport.readHeader(request.headers, 'x-correlation-id') ?? randomUUID();
  }

  static toSendTaskInput(
    taskId: string,
    authorId: string,
    body: unknown,
    request: HttpRequestLike,
  ): SendTaskMessageCommand {
    const parsed = postMessageSchema.safeParse(body);
    if (!parsed.success) {
      throw ConversationDomainError.invalidContent(firstField(parsed.error.issues));
    }
    return {
      taskId,
      authorId,
      input: parsed.data,
      correlationId: ConversationMapper.toCorrelationId(request),
    };
  }

  static toSendAgreementInput(
    agreementId: string,
    authorId: string,
    body: unknown,
    request: HttpRequestLike,
  ): SendAgreementMessageCommand {
    const parsed = postMessageSchema.safeParse(body);
    if (!parsed.success) {
      throw ConversationDomainError.invalidContent(firstField(parsed.error.issues));
    }
    return {
      agreementId,
      authorId,
      input: parsed.data,
      correlationId: ConversationMapper.toCorrelationId(request),
    };
  }

  static toListTaskInput(taskId: string, userId: string, query: unknown): ListTaskMessagesCommand {
    const parsed = listMessagesQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: firstField(parsed.error.issues),
      });
    }
    return { taskId, userId, query: parsed.data };
  }

  static toListAgreementInput(
    agreementId: string,
    userId: string,
    query: unknown,
  ): ListAgreementMessagesCommand {
    const parsed = listMessagesQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: firstField(parsed.error.issues),
      });
    }
    return { agreementId, userId, query: parsed.data };
  }

  static toResponse(value: unknown): JsonValue {
    return HttpMapper.toJsonBody(ConversationMapper.toMessageDto(value), RESPONSE_BODY_OPTIONS);
  }

  static toPaginatedResponse(result: PaginatedResult<ConversationMessageRecord>): JsonValue {
    const formatted = PaginationFormatter.format(result, (message) =>
      ConversationMapper.toMessageDto(message),
    );
    return HttpMapper.toJsonBody(formatted, RESPONSE_BODY_OPTIONS);
  }

  private static toMessageDto(value: unknown): ConversationMessageDto {
    if (!isJsonValue(value)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'response' });
    }
    const parsed = ConversationMessageDtoSchema.parse(value);
    return {
      ...parsed,
      authorLabel: parsed.authorLabel ?? parsed.authorId,
      message: parsed.message ?? parsed.body,
    };
  }
}
