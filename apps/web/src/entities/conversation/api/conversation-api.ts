import type { ConversationTargetType } from '@shared/constants/index';
import type { IHttpClient } from '@shared/contracts/http-client.port';
import type { PaginatedDto } from '@shared/dto/common';
import type {
  ConversationMessageDto,
  ListMessagesQueryDto,
  PostMessageRequestDto,
} from '@shared/dto/conversation';
import { agreementIdSchema } from '@shared/schemas/agreement';
import {
  ConversationMessageDtoSchema,
  listMessagesQuerySchema,
  postMessageSchema,
} from '@shared/schemas/conversation';
import { paginatedDtoSchema } from '@shared/schemas/pagination';
import { taskIdSchema } from '@shared/schemas/task';
import { getWebHttpClient } from '../../../shared/api/client';

export interface ConversationMessageEntityView {
  readonly id: string;
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
  readonly authorId: string;
  readonly authorLabel: string;
  readonly body: string;
  readonly createdAt: string;
}

function normalizeMessagePayload(payload: unknown): unknown {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return payload;
  }
  const record: Record<string, unknown> = { ...payload };
  if (typeof record.body !== 'string' && typeof record.message === 'string') {
    record.body = record.message;
  }
  return record;
}

function normalizeListPayload(payload: unknown): unknown {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return payload;
  }
  const record: Record<string, unknown> = { ...payload };
  if (Array.isArray(record.data)) {
    record.data = record.data.map(normalizeMessagePayload);
  }
  return record;
}

export function mapConversationMessageDto(
  dto: ConversationMessageDto,
): ConversationMessageEntityView {
  return {
    id: dto.id,
    targetType: dto.targetType,
    targetId: dto.targetId,
    authorId: dto.authorId,
    authorLabel: dto.authorLabel ?? dto.authorId,
    body: dto.body,
    createdAt: dto.createdAt,
  };
}

export function mapConversationMessagePageDto(
  dto: PaginatedDto<ConversationMessageDto>,
): PaginatedDto<ConversationMessageEntityView> {
  return {
    data: dto.data.map(mapConversationMessageDto),
    meta: dto.meta,
  };
}

function toQueryString(query: ListMessagesQueryDto): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(query)) {
    const value: unknown = Reflect.get(query, key);
    if (typeof value === 'string' || typeof value === 'number') {
      params.set(key, String(value));
    }
  }
  const serialized = params.toString();
  return serialized.length === 0 ? '' : `?${serialized}`;
}

export class ConversationApi {
  constructor(private readonly http: IHttpClient) {}

  async listTaskMessages(
    taskId: string,
    query: ListMessagesQueryDto,
  ): Promise<PaginatedDto<ConversationMessageEntityView>> {
    const id = taskIdSchema.parse(taskId);
    const params = listMessagesQuerySchema.parse(query);
    const payload = paginatedDtoSchema(ConversationMessageDtoSchema).parse(
      normalizeListPayload(
        await this.http.get(
          `/conversations/tasks/${encodeURIComponent(id)}/messages${toQueryString(params)}`,
        ),
      ),
    );
    return mapConversationMessagePageDto(payload);
  }

  async postTaskMessage(
    taskId: string,
    input: PostMessageRequestDto,
  ): Promise<ConversationMessageEntityView> {
    const id = taskIdSchema.parse(taskId);
    const body = postMessageSchema.parse(input);
    const payload = ConversationMessageDtoSchema.parse(
      normalizeMessagePayload(
        await this.http.post(`/conversations/tasks/${encodeURIComponent(id)}/messages`, body),
      ),
    );
    return mapConversationMessageDto(payload);
  }

  async listAgreementMessages(
    agreementId: string,
    query: ListMessagesQueryDto,
  ): Promise<PaginatedDto<ConversationMessageEntityView>> {
    const id = agreementIdSchema.parse(agreementId);
    const params = listMessagesQuerySchema.parse(query);
    const payload = paginatedDtoSchema(ConversationMessageDtoSchema).parse(
      normalizeListPayload(
        await this.http.get(
          `/conversations/agreements/${encodeURIComponent(id)}/messages${toQueryString(params)}`,
        ),
      ),
    );
    return mapConversationMessagePageDto(payload);
  }

  async postAgreementMessage(
    agreementId: string,
    input: PostMessageRequestDto,
  ): Promise<ConversationMessageEntityView> {
    const id = agreementIdSchema.parse(agreementId);
    const body = postMessageSchema.parse(input);
    const payload = ConversationMessageDtoSchema.parse(
      normalizeMessagePayload(
        await this.http.post(`/conversations/agreements/${encodeURIComponent(id)}/messages`, body),
      ),
    );
    return mapConversationMessageDto(payload);
  }
}

export const conversationApi = new ConversationApi(getWebHttpClient());
