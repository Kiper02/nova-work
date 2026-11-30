import { z } from 'zod';
import {
  CONVERSATION_TARGET_TYPES,
  MESSAGE_MAX_LENGTH,
  MESSAGE_MIN_LENGTH,
} from '../constants/index';
import { paginationQuerySchema } from './pagination';

const identifier = z.string().uuid();
const dateTime = z.string().datetime({ offset: false, precision: 0 });
const body = z.string().trim().min(MESSAGE_MIN_LENGTH).max(MESSAGE_MAX_LENGTH);

export const conversationMessageIdSchema = identifier;
export const conversationTargetTypeSchema = z.enum(CONVERSATION_TARGET_TYPES);
export const conversationMessageBodySchema = body;

export const postMessageSchema = z
  .object({
    message: body,
  })
  .strict();

export const createConversationMessageSchema = postMessageSchema;

export const listMessagesQuerySchema = paginationQuerySchema.strict();

export const ConversationMessageDtoSchema = z
  .object({
    id: identifier,
    targetType: conversationTargetTypeSchema,
    targetId: identifier,
    authorId: identifier,
    body,
    authorLabel: z.string().min(1).optional(),
    message: body.optional(),
    createdAt: dateTime,
  })
  .strict();

export const ConversationMessageListDtoSchema = z.array(ConversationMessageDtoSchema);
