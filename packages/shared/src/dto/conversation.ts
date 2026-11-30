import { z } from 'zod';
import {
  ConversationMessageDtoSchema,
  ConversationMessageListDtoSchema,
  createConversationMessageSchema,
  listMessagesQuerySchema,
  postMessageSchema,
} from '../schemas/conversation';

export type PostMessageRequestDto = z.infer<typeof postMessageSchema>;
export type CreateConversationMessageRequestDto = z.infer<typeof createConversationMessageSchema>;
export type ListMessagesQueryDto = z.infer<typeof listMessagesQuerySchema>;
export type ConversationMessageDto = Readonly<z.infer<typeof ConversationMessageDtoSchema>>;
export type ConversationMessageListDto = z.infer<typeof ConversationMessageListDtoSchema>;
