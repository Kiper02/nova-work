import type { ConversationTargetType } from '@shared/constants/index.js';
import type { IHttpClient } from '@shared/contracts/http-client.port.js';
import type { PaginationMetaDto } from '@shared/dto/common.js';
import type {
  ConversationMessageDto,
  ListMessagesQueryDto,
  PostMessageRequestDto,
} from '@shared/dto/conversation.js';
import { agreementIdSchema } from '@shared/schemas/agreement.js';
import {
  ConversationMessageDtoSchema,
  listMessagesQuerySchema,
  postMessageSchema,
} from '@shared/schemas/conversation.js';
import { paginatedDtoSchema } from '@shared/schemas/pagination.js';
import { taskIdSchema } from '@shared/schemas/task.js';
import type { z } from 'zod';
import { getMobileHttpClient } from '../../../shared/api/client.js';

export type ListMessagesInput = z.input<typeof listMessagesQuerySchema>;
export type SendMessageInput = z.input<typeof postMessageSchema>;

export interface ConversationMessageView {
  readonly id: string;
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
  readonly authorId: string;
  readonly authorLabel: string;
  readonly message: string;
  readonly createdAt: string;
}

export interface ConversationMessagePage {
  readonly data: readonly ConversationMessageView[];
  readonly meta: PaginationMetaDto;
}

function withBody(payload: unknown): unknown {
  if (typeof payload !== 'object' || payload === null) {
    return payload;
  }
  const candidate = payload as Readonly<Record<string, unknown>>;
  if (candidate['body'] === undefined && typeof candidate['message'] === 'string') {
    return { ...payload, body: candidate['message'] };
  }
  return payload;
}

function toView(dto: ConversationMessageDto): ConversationMessageView {
  return {
    id: dto.id,
    targetType: dto.targetType,
    targetId: dto.targetId,
    authorId: dto.authorId,
    authorLabel: dto.authorLabel ?? dto.authorId,
    message: dto.message ?? dto.body,
    createdAt: dto.createdAt,
  };
}

function messagePath(targetType: ConversationTargetType, targetId: string): string {
  if (targetType === 'TASK') {
    return `/conversations/tasks/${encodeURIComponent(taskIdSchema.parse(targetId))}/messages`;
  }
  return `/conversations/agreements/${encodeURIComponent(agreementIdSchema.parse(targetId))}/messages`;
}

function queryString(values: Record<string, number | undefined>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }
  return parts.length === 0 ? '' : `?${parts.join('&')}`;
}

export class ConversationApi {
  constructor(private readonly http: IHttpClient) {}

  async list(
    targetType: ConversationTargetType,
    targetId: string,
    query: ListMessagesInput = {},
  ): Promise<ConversationMessagePage> {
    const params: ListMessagesQueryDto = listMessagesQuerySchema.parse(query);
    const payload = paginatedDtoSchema(ConversationMessageDtoSchema).parse(
      withBody(
        await this.http.get(
          `${messagePath(targetType, targetId)}${queryString({ page: params.page, limit: params.limit })}`,
        ),
      ),
    );
    return { data: payload.data.map(toView), meta: payload.meta };
  }

  async post(
    targetType: ConversationTargetType,
    targetId: string,
    input: SendMessageInput,
  ): Promise<ConversationMessageView> {
    const body: PostMessageRequestDto = postMessageSchema.parse(input);
    return toView(
      ConversationMessageDtoSchema.parse(
        withBody(await this.http.post(messagePath(targetType, targetId), body)),
      ),
    );
  }
}

export const conversationApi = new ConversationApi(getMobileHttpClient());
