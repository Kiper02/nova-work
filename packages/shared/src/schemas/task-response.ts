import { z } from 'zod';
import { MESSAGE_MAX_LENGTH, MESSAGE_MIN_LENGTH, TASK_RESPONSE_STATUSES } from '../constants/index';
import { paginationQuerySchema } from './pagination';

const identifier = z.string().uuid();
const dateTime = z.string().datetime({ offset: false, precision: 0 });
const proposedPriceMinor = z.number().int().positive().safe();
const message = z.string().trim().min(MESSAGE_MIN_LENGTH).max(MESSAGE_MAX_LENGTH);
const futureDateTime = dateTime.refine((value) => Date.parse(value) > Date.now(), {
  message: 'proposedCompletionAt must be in the future',
});

export const taskResponseIdSchema = identifier;
export const taskResponseStatusSchema = z.enum(TASK_RESPONSE_STATUSES);
export const taskResponseMessageSchema = message;
export const taskResponseProposedPriceMinorSchema = proposedPriceMinor;

export const submitTaskResponseSchema = z
  .object({
    proposedPriceMinor,
    proposedCompletionAt: futureDateTime,
    message,
  })
  .strict();

export const createTaskResponseSchema = submitTaskResponseSchema;

export const updateTaskResponseSchema = z
  .object({
    proposedPriceMinor: proposedPriceMinor.optional(),
    proposedCompletionAt: futureDateTime.optional(),
    message: message.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one response field is required',
  });

export const listTaskResponsesQuerySchema = paginationQuerySchema
  .extend({
    status: taskResponseStatusSchema.optional(),
  })
  .strict();

export const listMyResponsesQuerySchema = listTaskResponsesQuerySchema;

export const TaskResponseDtoSchema = z
  .object({
    id: identifier,
    taskId: identifier,
    performerId: identifier,
    performerDisplayName: z.string().min(1).optional(),
    proposedPriceMinor,
    proposedCompletionAt: dateTime,
    message,
    status: taskResponseStatusSchema,
    submittedAt: dateTime,
    updatedAt: dateTime,
    decidedAt: dateTime.nullable().optional(),
  })
  .strict();

export const TaskResponseListDtoSchema = z.array(TaskResponseDtoSchema);
